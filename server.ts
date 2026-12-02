import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import {
  calculateQuote,
  db,
  generateUniqueBookingCode,
  getFullBackupSnapshot,
  getSettings,
  getUploadsDir,
  hashPassword,
  initDatabase,
  updateSettings,
  verifyPassword,
} from './src/server/db.ts';
import { sendBookingConfirmationEmail } from './src/server/mailer.ts';
import type { AdminUser, Booking, BookingStatus } from './src/shared/types.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.use(express.json({ limit: '10mb' }));

// Serve uploaded images safely
app.get('/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  const uploadsDir = getUploadsDir();
  const resolved = path.resolve(uploadsDir, filename);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).send('Not found');
    return;
  }
  res.sendFile(resolved);
});

// Token signing & verification (HMAC-SHA256)
interface TokenPayload {
  uid: number;
  username: string;
  role: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24, // 24h
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = auth.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  (req as express.Request & { adminUser?: TokenPayload }).adminUser = payload;
  next();
}

// SEO: robots.txt & dynamic sitemap.xml
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.APP_URL || `https://${getSettings().domain}`;
  res.type('text/plain');
  res.send(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\n\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = (process.env.APP_URL || `https://${getSettings().domain}`).replace(/\/$/, '');
  const sections = ['', '#traslados', '#aeropuertos', '#hoteles', '#destinos', '#tours', '#tarifas', '#reservar', '#nosotros', '#contacto'];
  const urls = sections
    .map(
      (hash) => `
  <url>
    <loc>${baseUrl}/${hash}</loc>
    <changefreq>weekly</changefreq>
    <priority>${hash === '' ? '1.0' : '0.8'}</priority>
  </url>`
    )
    .join('');
  res.type('application/xml');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`);
});

// Health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// Public Bootstrap Data
app.get('/api/bootstrap', (_req, res) => {
  const settings = getSettings();
  const vehicles = db.prepare('SELECT * FROM vehicles WHERE active = 1 ORDER BY is_primary DESC, sort_order ASC').all();
  const services = db.prepare('SELECT * FROM services WHERE active = 1 ORDER BY sort_order ASC').all();
  const airports = db.prepare('SELECT * FROM airports WHERE active = 1 ORDER BY id ASC').all();
  const ports = db.prepare('SELECT * FROM ports WHERE active = 1 ORDER BY id ASC').all();
  const hotels = db.prepare('SELECT * FROM hotels WHERE active = 1 ORDER BY province ASC, city ASC, name ASC').all();
  const destinations = db.prepare('SELECT * FROM destinations WHERE active = 1 ORDER BY featured DESC, id ASC').all();
  const tours = db.prepare('SELECT * FROM tours WHERE active = 1 ORDER BY sort_order ASC, id ASC').all();
  const rates = db.prepare('SELECT * FROM rates WHERE active = 1 ORDER BY id ASC').all();
  const today = new Date().toISOString().slice(0, 10);
  const promotions = db
    .prepare("SELECT * FROM promotions WHERE active = 1 AND (valid_until = '' OR valid_until >= ?) ORDER BY id DESC")
    .all(today);

  res.json({
    settings,
    vehicles,
    services,
    airports,
    ports,
    hotels,
    destinations,
    tours,
    rates,
    promotions,
  });
});

// Public Quote Calculator
app.post('/api/quote', (req, res) => {
  const {
    originName = '',
    originType = '',
    destinationName = '',
    destinationType = '',
    passengers = 1,
    tripMode = 'one_way',
    hoursRequested = 0,
    tourSlug = '',
    promoCode = '',
    paymentMode = 'arrival',
  } = req.body || {};

  const quote = calculateQuote({
    originName: String(originName),
    originType: String(originType),
    destinationName: String(destinationName),
    destinationType: String(destinationType),
    passengers: Number(passengers) || 1,
    tripMode,
    hoursRequested: Number(hoursRequested) || 0,
    tourSlug: String(tourSlug),
    promoCode: String(promoCode),
    paymentMode,
  });

  res.json(quote);
});

// Create Booking
app.post('/api/bookings', async (req, res) => {
  try {
    const body = req.body || {};
    const requiredFields = ['originName', 'destinationName', 'pickupDate', 'pickupTime', 'clientName', 'clientEmail', 'clientPhone'];
    for (const f of requiredFields) {
      if (!String(body[f] || '').trim()) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    const email = String(body.clientEmail).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    const passengers = Math.max(1, Math.min(50, Number(body.passengers) || 1));
    const luggage = Math.max(0, Math.min(60, Number(body.luggage) || 0));
    const tripMode = ['one_way', 'round_trip', 'hourly', 'tour'].includes(body.tripMode) ? body.tripMode : 'one_way';
    const paymentMethod = ['Visa', 'Mastercard', 'American Express', 'Clave', 'Efectivo'].includes(body.paymentMethod)
      ? body.paymentMethod
      : 'Efectivo';
    const paymentMode = ['full', 'deposit', 'arrival'].includes(body.paymentMode) ? body.paymentMode : 'arrival';

    // Always recalculate authoritative price server-side
    const quote = calculateQuote({
      originName: String(body.originName),
      originType: String(body.originType || ''),
      destinationName: String(body.destinationName),
      destinationType: String(body.destinationType || ''),
      passengers,
      tripMode,
      hoursRequested: Number(body.hoursRequested) || 0,
      tourSlug: String(body.tourSlug || ''),
      promoCode: String(body.promoCode || ''),
      paymentMode,
    });

    const primaryVehicle = db
      .prepare('SELECT id, name FROM vehicles WHERE active = 1 ORDER BY is_primary DESC, sort_order ASC LIMIT 1')
      .get() as { id: number; name: string } | undefined;

    const bookingCode = generateUniqueBookingCode();
    const settings = getSettings();
    const paymentStatus =
      paymentMode === 'arrival' || paymentMethod === 'Efectivo'
        ? 'pending'
        : 'pending_verification';

    const insert = db.prepare(`
      INSERT INTO bookings (
        booking_code, service_type, trip_mode, hours_requested,
        origin_type, origin_name, destination_type, destination_name,
        pickup_date, pickup_time, passengers, luggage, flight_number,
        client_name, client_country, client_email, client_phone, notes,
        vehicle_id, vehicle_name, promo_code, discount_amount,
        quoted_price, requires_quote, payment_method, payment_mode,
        deposit_amount, balance_due, payment_status, status, language
      ) VALUES (
        @booking_code, @service_type, @trip_mode, @hours_requested,
        @origin_type, @origin_name, @destination_type, @destination_name,
        @pickup_date, @pickup_time, @passengers, @luggage, @flight_number,
        @client_name, @client_country, @client_email, @client_phone, @notes,
        @vehicle_id, @vehicle_name, @promo_code, @discount_amount,
        @quoted_price, @requires_quote, @payment_method, @payment_mode,
        @deposit_amount, @balance_due, @payment_status, @status, @language
      )
    `);

    insert.run({
      booking_code: bookingCode,
      service_type: String(body.serviceType || 'traslado_privado'),
      trip_mode: tripMode,
      hours_requested: Number(body.hoursRequested) || 0,
      origin_type: String(body.originType || ''),
      origin_name: String(body.originName).trim(),
      destination_type: String(body.destinationType || ''),
      destination_name: String(body.destinationName).trim(),
      pickup_date: String(body.pickupDate).trim(),
      pickup_time: String(body.pickupTime).trim(),
      passengers,
      luggage,
      flight_number: String(body.flightNumber || '').trim(),
      client_name: String(body.clientName).trim(),
      client_country: String(body.clientCountry || '').trim(),
      client_email: email,
      client_phone: String(body.clientPhone).trim(),
      notes: String(body.notes || '').trim(),
      vehicle_id: primaryVehicle?.id || null,
      vehicle_name: primaryVehicle?.name || 'GAC GS8 New Speed Silver 2026 4WD',
      promo_code: quote.promoApplied || '',
      discount_amount: quote.discountAmount || 0,
      quoted_price: quote.finalPrice,
      requires_quote: quote.requiresQuote ? 1 : 0,
      payment_method: paymentMethod,
      payment_mode: paymentMode,
      deposit_amount: quote.depositAmount,
      balance_due: quote.balanceDue,
      payment_status: paymentStatus,
      status: 'pendiente',
      language: body.language === 'en' ? 'en' : 'es',
    });

    const created = db.prepare('SELECT * FROM bookings WHERE booking_code = ?').get(bookingCode) as Booking;
    const emailSent = await sendBookingConfirmationEmail(created, settings, 'created');
    if (emailSent) {
      db.prepare('UPDATE bookings SET email_sent = 1 WHERE id = ?').run(created.id);
      created.email_sent = 1;
    }

    res.status(201).json({
      booking: created,
      emailSent,
      gatewayConfigured: Boolean(settings.payment_gateway_url),
      gatewayUrl: settings.payment_gateway_url || null,
    });
  } catch (err) {
    console.error('Error creating booking:', err);
    res.status(500).json({ error: 'Unable to create booking' });
  }
});

// Lookup booking by code + optional verification
app.get('/api/bookings/lookup', (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Booking code required' });
    return;
  }
  const booking = db.prepare('SELECT * FROM bookings WHERE upper(booking_code) = ?').get(code) as Booking | undefined;
  if (!booking) {
    res.status(404).json({ error: 'Reservation not found' });
    return;
  }
  // Return safe booking summary for lookup
  res.json({ booking });
});

// Client Modification or Cancellation Request
app.post('/api/bookings/:code/request', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const { action, message = '', clientEmail = '' } = req.body || {};

  const booking = db.prepare('SELECT * FROM bookings WHERE upper(booking_code) = ?').get(code) as Booking | undefined;
  if (!booking) {
    res.status(404).json({ error: 'Reservation not found' });
    return;
  }
  if (clientEmail && booking.client_email.toLowerCase() !== String(clientEmail).trim().toLowerCase()) {
    res.status(403).json({ error: 'Email does not match reservation' });
    return;
  }

  if (action === 'cancel') {
    db.prepare(
      `UPDATE bookings SET cancellation_reason = ?, status = 'cancelada', updated_at = datetime('now') WHERE id = ?`
    ).run(String(message || 'Cancelación solicitada por el cliente').trim(), booking.id);
  } else {
    db.prepare(
      `UPDATE bookings SET modification_request = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(String(message || 'Solicitud de modificación').trim(), booking.id);
  }

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id) as Booking;
  await sendBookingConfirmationEmail(updated, getSettings(), action === 'cancel' ? 'cancelled' : 'updated');
  res.json({ booking: updated });
});

// Contact Inquiries
app.post('/api/inquiries', (req, res) => {
  const { name = '', email = '', phone = '', country = '', subject = '', message = '' } = req.body || {};
  if (!String(name).trim() || !String(email).trim() || !String(message).trim()) {
    res.status(400).json({ error: 'Name, email, and message are required' });
    return;
  }
  const result = db
    .prepare(
      'INSERT INTO inquiries (name, email, phone, country, subject, message) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      String(name).trim(),
      String(email).trim(),
      String(phone).trim(),
      String(country).trim(),
      String(subject).trim(),
      String(message).trim()
    );
  res.status(201).json({ id: result.lastInsertRowid, ok: true });
});

// ---------------- ADMIN AUTHENTICATION ----------------

app.get('/api/auth/status', (_req, res) => {
  const count = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
  res.json({
    needsSetup: count === 0 && !hasEnvPasscode,
    hasEnvPasscode,
  });
});

app.post('/api/auth/setup', (req, res) => {
  const count = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
  if (count > 0 || hasEnvPasscode) {
    res.status(403).json({ error: 'Admin account already initialized' });
    return;
  }

  const { username = '', fullName = '', email = '', password = '' } = req.body || {};
  if (String(username).trim().length < 3 || String(password).length < 6) {
    res.status(400).json({ error: 'Username (min 3 chars) and password (min 6 chars) are required' });
    return;
  }

  const hash = hashPassword(String(password));
  const info = db
    .prepare('INSERT INTO admin_users (username, full_name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)')
    .run(
      String(username).trim().toLowerCase(),
      String(fullName || 'Propietario H.G. Travel').trim(),
      String(email || getSettings().email).trim(),
      'owner',
      hash
    );

  const token = signToken({
    uid: Number(info.lastInsertRowid),
    username: String(username).trim().toLowerCase(),
    role: 'owner',
  });

  res.status(201).json({
    token,
    user: {
      id: Number(info.lastInsertRowid),
      username: String(username).trim().toLowerCase(),
      full_name: String(fullName || 'Propietario H.G. Travel').trim(),
      email: String(email || getSettings().email).trim(),
      role: 'owner',
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username = '', password = '' } = req.body || {};
  const cleanUser = String(username).trim().toLowerCase();
  const rawPass = String(password);

  // Check ADMIN_PASSCODE override if configured in environment
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && rawPass === envPass) {
    const token = signToken({ uid: 0, username: cleanUser || 'owner', role: 'owner' });
    res.json({
      token,
      user: {
        id: 0,
        username: cleanUser || 'owner',
        full_name: 'Propietario Principal',
        email: getSettings().email,
        role: 'owner',
      },
    });
    return;
  }

  const user = db
    .prepare('SELECT * FROM admin_users WHERE lower(username) = ? AND active = 1')
    .get(cleanUser) as (AdminUser & { password_hash: string }) | undefined;

  if (!user || !verifyPassword(rawPass, user.password_hash)) {
    res.status(401).json({ error: 'Credenciales inválidas / Invalid credentials' });
    return;
  }

  const token = signToken({ uid: user.id, username: user.username, role: user.role });
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    },
  });
});

app.get('/api/auth/me', requireAdmin, (req, res) => {
  const adminUser = (req as express.Request & { adminUser?: TokenPayload }).adminUser;
  res.json({ user: adminUser });
});

// ---------------- ADMIN PROTECTED ROUTES (20 MANDATORY FUNCTIONS) ----------------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC').all() as Booking[];
  const inquiries = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all();
  const hotels = db.prepare('SELECT * FROM hotels ORDER BY province ASC, city ASC, name ASC').all();
  const destinations = db.prepare('SELECT * FROM destinations ORDER BY id ASC').all();
  const tours = db.prepare('SELECT * FROM tours ORDER BY sort_order ASC, id ASC').all();
  const rates = db.prepare('SELECT * FROM rates ORDER BY id ASC').all();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order ASC').all();
  const airports = db.prepare('SELECT * FROM airports ORDER BY id ASC').all();
  const ports = db.prepare('SELECT * FROM ports ORDER BY id ASC').all();
  const vehicles = db.prepare('SELECT * FROM vehicles ORDER BY is_primary DESC, sort_order ASC').all();
  const promotions = db.prepare('SELECT * FROM promotions ORDER BY id DESC').all();
  const users = db.prepare('SELECT id, username, full_name, email, role, active, created_at FROM admin_users ORDER BY id ASC').all();
  const settings = getSettings();

  // Compute statistics
  const stats = {
    totalBookings: bookings.length,
    confirmed: bookings.filter((b) => b.status === 'confirmada').length,
    pending: bookings.filter((b) => b.status === 'pendiente').length,
    inProgress: bookings.filter((b) => b.status === 'en_proceso').length,
    completed: bookings.filter((b) => b.status === 'completada').length,
    cancelled: bookings.filter((b) => b.status === 'cancelada').length,
    totalRevenue: bookings
      .filter((b) => b.status !== 'cancelada' && b.quoted_price != null)
      .reduce((acc, b) => acc + Number(b.quoted_price || 0), 0),
    completedRevenue: bookings
      .filter((b) => b.status === 'completada' && b.quoted_price != null)
      .reduce((acc, b) => acc + Number(b.quoted_price || 0), 0),
    topDestinations: Object.entries(
      bookings.reduce<Record<string, number>>((acc, b) => {
        const key = b.destination_name || 'Otros';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count })),
  };

  // Aggregated client history
  const clientMap = new Map<
    string,
    {
      name: string;
      email: string;
      phone: string;
      country: string;
      bookingsCount: number;
      totalSpent: number;
      lastTripDate: string;
      codes: string[];
    }
  >();

  for (const b of bookings) {
    const key = b.client_email.toLowerCase();
    const existing = clientMap.get(key);
    const amount = b.status !== 'cancelada' && b.quoted_price ? Number(b.quoted_price) : 0;
    if (existing) {
      existing.bookingsCount += 1;
      existing.totalSpent += amount;
      existing.codes.push(b.booking_code);
      if (b.pickup_date > existing.lastTripDate) existing.lastTripDate = b.pickup_date;
    } else {
      clientMap.set(key, {
        name: b.client_name,
        email: b.client_email,
        phone: b.client_phone,
        country: b.client_country,
        bookingsCount: 1,
        totalSpent: amount,
        lastTripDate: b.pickup_date,
        codes: [b.booking_code],
      });
    }
  }

  res.json({
    stats,
    bookings,
    clients: Array.from(clientMap.values()),
    inquiries,
    hotels,
    destinations,
    tours,
    rates,
    services,
    airports,
    ports,
    vehicles,
    promotions,
    users,
    settings,
  });
});

// Admin Image Upload (base64 data URI -> safe local file in data/uploads/)
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const { dataUrl = '', filename = 'upload.jpg' } = req.body || {};
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!match) {
    res.status(400).json({ error: 'Invalid image format (PNG, JPG, WEBP allowed)' });
    return;
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'Image exceeds 5MB limit' });
    return;
  }
  const safeBase = path
    .basename(String(filename), path.extname(String(filename)))
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 32) || 'photo';
  const outName = `${safeBase}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
  const uploadsDir = getUploadsDir();
  const target = path.resolve(uploadsDir, outName);
  if (!target.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid path' });
    return;
  }
  fs.writeFileSync(target, buffer);
  res.json({ url: `/uploads/${outName}` });
});

// 1. Hotels CRUD
app.post('/api/admin/hotels', requireAdmin, (req, res) => {
  const b = req.body || {};
  const info = db
    .prepare(
      'INSERT INTO hotels (name, province, city, zone, address, category, image_url, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(b.name, b.province, b.city, b.zone || '', b.address || '', b.category || '', b.image_url || '', b.active ?? 1);
  res.status(201).json(db.prepare('SELECT * FROM hotels WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/hotels/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE hotels SET name=?, province=?, city=?, zone=?, address=?, category=?, image_url=?, active=? WHERE id=?'
  ).run(b.name, b.province, b.city, b.zone || '', b.address || '', b.category || '', b.image_url || '', b.active ?? 1, id);
  res.json(db.prepare('SELECT * FROM hotels WHERE id = ?').get(id));
});

app.delete('/api/admin/hotels/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM hotels WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 2. Destinations CRUD
app.post('/api/admin/destinations', requireAdmin, (req, res) => {
  const b = req.body || {};
  const slug =
    String(b.slug || b.name_es || 'destino')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString(36);
  const info = db
    .prepare(
      'INSERT INTO destinations (slug, name_es, name_en, region, province, description_es, description_en, highlights_es, highlights_en, image_url, featured, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      slug,
      b.name_es,
      b.name_en,
      b.region,
      b.province,
      b.description_es || '',
      b.description_en || '',
      b.highlights_es || '',
      b.highlights_en || '',
      b.image_url || '',
      b.featured ?? 0,
      b.active ?? 1
    );
  res.status(201).json(db.prepare('SELECT * FROM destinations WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/destinations/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE destinations SET name_es=?, name_en=?, region=?, province=?, description_es=?, description_en=?, highlights_es=?, highlights_en=?, image_url=?, featured=?, active=? WHERE id=?'
  ).run(
    b.name_es,
    b.name_en,
    b.region,
    b.province,
    b.description_es || '',
    b.description_en || '',
    b.highlights_es || '',
    b.highlights_en || '',
    b.image_url || '',
    b.featured ?? 0,
    b.active ?? 1,
    id
  );
  res.json(db.prepare('SELECT * FROM destinations WHERE id = ?').get(id));
});

app.delete('/api/admin/destinations/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM destinations WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 3. Tours CRUD
app.post('/api/admin/tours', requireAdmin, (req, res) => {
  const b = req.body || {};
  const slug =
    String(b.slug || b.title_es || 'tour')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString(36);
  const info = db
    .prepare(
      'INSERT INTO tours (slug, title_es, title_en, summary_es, summary_en, itinerary_es, itinerary_en, duration_hours, base_price_1_2, extra_passenger_price, max_passengers, image_url, highlights_es, highlights_en, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      slug,
      b.title_es,
      b.title_en,
      b.summary_es || '',
      b.summary_en || '',
      b.itinerary_es || '',
      b.itinerary_en || '',
      Number(b.duration_hours) || 5,
      Number(b.base_price_1_2) || 120,
      Number(b.extra_passenger_price) || 25,
      Number(b.max_passengers) || 6,
      b.image_url || '',
      b.highlights_es || '',
      b.highlights_en || '',
      b.active ?? 1,
      Number(b.sort_order) || 10
    );
  res.status(201).json(db.prepare('SELECT * FROM tours WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/tours/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE tours SET title_es=?, title_en=?, summary_es=?, summary_en=?, itinerary_es=?, itinerary_en=?, duration_hours=?, base_price_1_2=?, extra_passenger_price=?, max_passengers=?, image_url=?, highlights_es=?, highlights_en=?, active=?, sort_order=? WHERE id=?'
  ).run(
    b.title_es,
    b.title_en,
    b.summary_es || '',
    b.summary_en || '',
    b.itinerary_es || '',
    b.itinerary_en || '',
    Number(b.duration_hours) || 5,
    Number(b.base_price_1_2) || 120,
    Number(b.extra_passenger_price) || 25,
    Number(b.max_passengers) || 6,
    b.image_url || '',
    b.highlights_es || '',
    b.highlights_en || '',
    b.active ?? 1,
    Number(b.sort_order) || 10,
    id
  );
  res.json(db.prepare('SELECT * FROM tours WHERE id = ?').get(id));
});

app.delete('/api/admin/tours/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM tours WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 4 & 5 & 18. Rates & Routes CRUD
app.post('/api/admin/rates', requireAdmin, (req, res) => {
  const b = req.body || {};
  const info = db
    .prepare(
      `INSERT INTO rates (
        origin_key, origin_label_es, origin_label_en, destination_key, destination_label_es, destination_label_en,
        service_type, price_1_2, price_3, price_4, price_5, price_6,
        roundtrip_discount_pct, hourly_rate, group_rate, supplement_fee, supplement_label_es, supplement_label_en,
        notes_es, notes_en, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      b.origin_key || String(b.origin_label_es || '').toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      b.origin_label_es,
      b.origin_label_en || b.origin_label_es,
      b.destination_key || String(b.destination_label_es || '').toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      b.destination_label_es,
      b.destination_label_en || b.destination_label_es,
      b.service_type || 'traslado_privado',
      Number(b.price_1_2) || 0,
      Number(b.price_3) || 0,
      Number(b.price_4) || 0,
      Number(b.price_5) || 0,
      Number(b.price_6) || 0,
      Number(b.roundtrip_discount_pct) || 0,
      Number(b.hourly_rate) || 45,
      Number(b.group_rate) || 0,
      Number(b.supplement_fee) || 0,
      b.supplement_label_es || '',
      b.supplement_label_en || '',
      b.notes_es || '',
      b.notes_en || '',
      b.active ?? 1
    );
  res.status(201).json(db.prepare('SELECT * FROM rates WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/rates/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    `UPDATE rates SET
      origin_key=?, origin_label_es=?, origin_label_en=?, destination_key=?, destination_label_es=?, destination_label_en=?,
      service_type=?, price_1_2=?, price_3=?, price_4=?, price_5=?, price_6=?,
      roundtrip_discount_pct=?, hourly_rate=?, group_rate=?, supplement_fee=?, supplement_label_es=?, supplement_label_en=?,
      notes_es=?, notes_en=?, active=?
     WHERE id=?`
  ).run(
    b.origin_key,
    b.origin_label_es,
    b.origin_label_en,
    b.destination_key,
    b.destination_label_es,
    b.destination_label_en,
    b.service_type,
    Number(b.price_1_2) || 0,
    Number(b.price_3) || 0,
    Number(b.price_4) || 0,
    Number(b.price_5) || 0,
    Number(b.price_6) || 0,
    Number(b.roundtrip_discount_pct) || 0,
    Number(b.hourly_rate) || 45,
    Number(b.group_rate) || 0,
    Number(b.supplement_fee) || 0,
    b.supplement_label_es || '',
    b.supplement_label_en || '',
    b.notes_es || '',
    b.notes_en || '',
    b.active ?? 1,
    id
  );
  res.json(db.prepare('SELECT * FROM rates WHERE id = ?').get(id));
});

app.delete('/api/admin/rates/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM rates WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 6, 7, 8. Settings (texts, contact, SEO, payment gateway, FAQ, Terms)
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  updateSettings(req.body || {});
  res.json(getSettings());
});

// 9 & 10. Bookings Management
app.put('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Booking | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Booking not found' });
    return;
  }

  const b = req.body || {};
  const allowedStatuses: BookingStatus[] = ['pendiente', 'confirmada', 'en_proceso', 'completada', 'cancelada'];
  const nextStatus = allowedStatuses.includes(b.status) ? b.status : existing.status;

  db.prepare(
    `UPDATE bookings SET
      status = ?,
      quoted_price = ?,
      requires_quote = ?,
      payment_status = ?,
      vehicle_id = ?,
      vehicle_name = ?,
      notes = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    nextStatus,
    b.quoted_price !== undefined ? (b.quoted_price === null ? null : Number(b.quoted_price)) : existing.quoted_price,
    b.requires_quote !== undefined ? Number(b.requires_quote) : existing.requires_quote,
    b.payment_status || existing.payment_status,
    b.vehicle_id !== undefined ? b.vehicle_id : existing.vehicle_id,
    b.vehicle_name !== undefined ? b.vehicle_name : existing.vehicle_name,
    b.notes !== undefined ? b.notes : existing.notes,
    id
  );

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Booking;
  if (nextStatus !== existing.status && (nextStatus === 'confirmada' || nextStatus === 'cancelada')) {
    await sendBookingConfirmationEmail(updated, getSettings(), nextStatus === 'confirmada' ? 'confirmed' : 'cancelled');
  }
  res.json(updated);
});

// 13. Promotions CRUD
app.post('/api/admin/promotions', requireAdmin, (req, res) => {
  const b = req.body || {};
  const info = db
    .prepare(
      'INSERT INTO promotions (code, title_es, title_en, description_es, description_en, discount_type, discount_value, valid_until, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      String(b.code || '').toUpperCase().trim(),
      b.title_es,
      b.title_en || b.title_es,
      b.description_es || '',
      b.description_en || '',
      b.discount_type === 'fixed' ? 'fixed' : 'percent',
      Number(b.discount_value) || 0,
      b.valid_until || '',
      b.active ?? 1
    );
  res.status(201).json(db.prepare('SELECT * FROM promotions WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/promotions/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE promotions SET code=?, title_es=?, title_en=?, description_es=?, description_en=?, discount_type=?, discount_value=?, valid_until=?, active=? WHERE id=?'
  ).run(
    String(b.code || '').toUpperCase().trim(),
    b.title_es,
    b.title_en,
    b.description_es || '',
    b.description_en || '',
    b.discount_type === 'fixed' ? 'fixed' : 'percent',
    Number(b.discount_value) || 0,
    b.valid_until || '',
    b.active ?? 1,
    id
  );
  res.json(db.prepare('SELECT * FROM promotions WHERE id = ?').get(id));
});

app.delete('/api/admin/promotions/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM promotions WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 14. Services Toggle & Edit
app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE services SET title_es=?, title_en=?, description_es=?, description_en=?, active=? WHERE id=?').run(
    b.title_es,
    b.title_en,
    b.description_es,
    b.description_en,
    b.active ?? 1,
    id
  );
  res.json(db.prepare('SELECT * FROM services WHERE id = ?').get(id));
});

// 15. Airports CRUD
app.post('/api/admin/airports', requireAdmin, (req, res) => {
  const b = req.body || {};
  const info = db
    .prepare(
      'INSERT INTO airports (code, name_es, name_en, city, province, description_es, description_en, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      String(b.code || '').toUpperCase().trim(),
      b.name_es,
      b.name_en || b.name_es,
      b.city || '',
      b.province || '',
      b.description_es || '',
      b.description_en || '',
      b.active ?? 1
    );
  res.status(201).json(db.prepare('SELECT * FROM airports WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/airports/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE airports SET code=?, name_es=?, name_en=?, city=?, province=?, description_es=?, description_en=?, active=? WHERE id=?'
  ).run(
    String(b.code || '').toUpperCase().trim(),
    b.name_es,
    b.name_en,
    b.city || '',
    b.province || '',
    b.description_es || '',
    b.description_en || '',
    b.active ?? 1,
    id
  );
  res.json(db.prepare('SELECT * FROM airports WHERE id = ?').get(id));
});

app.delete('/api/admin/airports/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM airports WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 16. Ports CRUD
app.post('/api/admin/ports', requireAdmin, (req, res) => {
  const b = req.body || {};
  const info = db
    .prepare(
      'INSERT INTO ports (name_es, name_en, city, province, port_type, description_es, description_en, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      b.name_es,
      b.name_en || b.name_es,
      b.city || '',
      b.province || '',
      b.port_type || 'Cruceros',
      b.description_es || '',
      b.description_en || '',
      b.active ?? 1
    );
  res.status(201).json(db.prepare('SELECT * FROM ports WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/ports/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE ports SET name_es=?, name_en=?, city=?, province=?, port_type=?, description_es=?, description_en=?, active=? WHERE id=?'
  ).run(
    b.name_es,
    b.name_en,
    b.city || '',
    b.province || '',
    b.port_type || 'Cruceros',
    b.description_es || '',
    b.description_en || '',
    b.active ?? 1,
    id
  );
  res.json(db.prepare('SELECT * FROM ports WHERE id = ?').get(id));
});

app.delete('/api/admin/ports/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM ports WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 17. Vehicles CRUD
app.post('/api/admin/vehicles', requireAdmin, (req, res) => {
  const b = req.body || {};
  const info = db
    .prepare(
      'INSERT INTO vehicles (name, brand_model, year, drivetrain, interior_es, interior_en, features_es, features_en, max_passengers, max_luggage, image_url, is_primary, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      b.name,
      b.brand_model || b.name,
      Number(b.year) || 2026,
      b.drivetrain || '',
      b.interior_es || '',
      b.interior_en || '',
      b.features_es || '',
      b.features_en || '',
      Number(b.max_passengers) || 6,
      Number(b.max_luggage) || 6,
      b.image_url || '',
      b.is_primary ? 1 : 0,
      b.active ?? 1,
      Number(b.sort_order) || 10
    );
  res.status(201).json(db.prepare('SELECT * FROM vehicles WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/admin/vehicles/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE vehicles SET name=?, brand_model=?, year=?, drivetrain=?, interior_es=?, interior_en=?, features_es=?, features_en=?, max_passengers=?, max_luggage=?, image_url=?, is_primary=?, active=?, sort_order=? WHERE id=?'
  ).run(
    b.name,
    b.brand_model,
    Number(b.year) || 2026,
    b.drivetrain || '',
    b.interior_es || '',
    b.interior_en || '',
    b.features_es || '',
    b.features_en || '',
    Number(b.max_passengers) || 6,
    Number(b.max_luggage) || 6,
    b.image_url || '',
    b.is_primary ? 1 : 0,
    b.active ?? 1,
    Number(b.sort_order) || 10,
    id
  );
  res.json(db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id));
});

app.delete('/api/admin/vehicles/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM vehicles WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// 19. Admin Users CRUD
app.post('/api/admin/users', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.username || !b.password || String(b.password).length < 6) {
    res.status(400).json({ error: 'Username and password (min 6 chars) required' });
    return;
  }
  const hash = hashPassword(String(b.password));
  const info = db
    .prepare('INSERT INTO admin_users (username, full_name, email, role, password_hash, active) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      String(b.username).trim().toLowerCase(),
      String(b.full_name || b.username).trim(),
      String(b.email || '').trim(),
      b.role === 'owner' ? 'owner' : 'manager',
      hash,
      1
    );
  res
    .status(201)
    .json(
      db.prepare('SELECT id, username, full_name, email, role, active, created_at FROM admin_users WHERE id = ?').get(info.lastInsertRowid)
    );
});

app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  if (b.password && String(b.password).length >= 6) {
    const hash = hashPassword(String(b.password));
    db.prepare('UPDATE admin_users SET full_name=?, email=?, role=?, active=?, password_hash=? WHERE id=?').run(
      b.full_name,
      b.email,
      b.role === 'owner' ? 'owner' : 'manager',
      b.active ?? 1,
      hash,
      id
    );
  } else {
    db.prepare('UPDATE admin_users SET full_name=?, email=?, role=?, active=? WHERE id=?').run(
      b.full_name,
      b.email,
      b.role === 'owner' ? 'owner' : 'manager',
      b.active ?? 1,
      id
    );
  }
  res.json(db.prepare('SELECT id, username, full_name, email, role, active, created_at FROM admin_users WHERE id = ?').get(id));
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const count = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  if (count <= 1) {
    res.status(400).json({ error: 'Cannot delete the last admin account' });
    return;
  }
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Inquiries status update
app.put('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status || 'respondido';
  db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
  res.json(db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id));
});

// Full DB Backup JSON Export
app.get('/api/admin/backup', requireAdmin, (_req, res) => {
  const snapshot = getFullBackupSnapshot();
  res.setHeader('Content-Disposition', `attachment; filename="hgtravel-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(snapshot);
});

// Full Project Source Code ZIP Export (Admin Only)
app.get('/api/admin/export-source', requireAdmin, async (_req, res) => {
  try {
    const rootDir = path.resolve(process.cwd());
    const zip = new JSZip();

    const rootFiles = [
      'server.ts',
      'index.html',
      'package.json',
      'tsconfig.json',
      'vite.config.ts',
      'metadata.json',
      '.env.example',
      'ADMIN_GUIDE.md',
    ];

    for (const rel of rootFiles) {
      const full = path.resolve(rootDir, rel);
      if (full.startsWith(rootDir + path.sep) && fs.existsSync(full) && fs.statSync(full).isFile()) {
        zip.file(rel, fs.readFileSync(full));
      }
    }

    const addDirectorySafe = (subDir: string) => {
      const base = path.resolve(rootDir, subDir);
      if (!base.startsWith(rootDir + path.sep) || !fs.existsSync(base)) return;
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.name.startsWith('.env') || entry.name === 'node_modules' || entry.name === 'dist') continue;
          const fullPath = path.resolve(dir, entry.name);
          if (!fullPath.startsWith(base + path.sep)) continue;
          if (entry.isDirectory()) {
            walk(fullPath);
          } else if (entry.isFile()) {
            const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
            zip.file(relPath, fs.readFileSync(fullPath));
          }
        }
      };
      walk(base);
    };

    addDirectorySafe('src');
    addDirectorySafe('public');

    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hgtravel-codigo-fuente-${new Date().toISOString().slice(0, 10)}.zip"`
    );
    res.send(buffer);
  } catch (err) {
    console.error('Source export failed:', err);
    res.status(500).json({ error: 'Unable to export source archive' });
  }
});

// Vite Middleware (Dev) or Static Serve (Prod)
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`H.G. Travel & Tours Panamá server listening on http://localhost:${PORT}`);
  });
}

startServer();
