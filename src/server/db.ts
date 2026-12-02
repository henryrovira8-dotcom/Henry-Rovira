import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  SEED_AIRPORTS,
  SEED_DESTINATIONS,
  SEED_HOTELS,
  SEED_PORTS,
  SEED_PROMOTIONS,
  SEED_RATES,
  SEED_SERVICES,
  SEED_SETTINGS,
  SEED_TOURS,
  SEED_VEHICLES,
} from './seedData.ts';
import type {
  AdminUser,
  Airport,
  Booking,
  Destination,
  Hotel,
  Port,
  Promotion,
  QuoteCalculation,
  Rate,
  ServiceItem,
  SiteSettings,
  Tour,
  Vehicle,
} from '../shared/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'hgtravel.db');
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function getUploadsDir() {
  return UPLOADS_DIR;
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand_model TEXT NOT NULL,
      year INTEGER NOT NULL DEFAULT 2026,
      drivetrain TEXT NOT NULL DEFAULT '',
      interior_es TEXT NOT NULL DEFAULT '',
      interior_en TEXT NOT NULL DEFAULT '',
      features_es TEXT NOT NULL DEFAULT '',
      features_en TEXT NOT NULL DEFAULT '',
      max_passengers INTEGER NOT NULL DEFAULT 6,
      max_luggage INTEGER NOT NULL DEFAULT 6,
      image_url TEXT NOT NULL DEFAULT '',
      is_primary INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_key TEXT UNIQUE NOT NULL,
      title_es TEXT NOT NULL,
      title_en TEXT NOT NULL,
      description_es TEXT NOT NULL,
      description_en TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS airports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name_es TEXT NOT NULL,
      name_en TEXT NOT NULL,
      city TEXT NOT NULL,
      province TEXT NOT NULL,
      description_es TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS ports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_es TEXT NOT NULL,
      name_en TEXT NOT NULL,
      city TEXT NOT NULL,
      province TEXT NOT NULL,
      port_type TEXT NOT NULL DEFAULT 'Cruceros',
      description_es TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      province TEXT NOT NULL,
      city TEXT NOT NULL,
      zone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS destinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_es TEXT NOT NULL,
      name_en TEXT NOT NULL,
      region TEXT NOT NULL,
      province TEXT NOT NULL,
      description_es TEXT NOT NULL,
      description_en TEXT NOT NULL,
      highlights_es TEXT NOT NULL DEFAULT '',
      highlights_en TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title_es TEXT NOT NULL,
      title_en TEXT NOT NULL,
      summary_es TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      itinerary_es TEXT NOT NULL,
      itinerary_en TEXT NOT NULL,
      duration_hours INTEGER NOT NULL DEFAULT 5,
      base_price_1_2 REAL NOT NULL DEFAULT 120,
      extra_passenger_price REAL NOT NULL DEFAULT 25,
      max_passengers INTEGER NOT NULL DEFAULT 6,
      image_url TEXT NOT NULL DEFAULT '',
      highlights_es TEXT NOT NULL DEFAULT '',
      highlights_en TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      origin_key TEXT NOT NULL,
      origin_label_es TEXT NOT NULL,
      origin_label_en TEXT NOT NULL,
      destination_key TEXT NOT NULL,
      destination_label_es TEXT NOT NULL,
      destination_label_en TEXT NOT NULL,
      service_type TEXT NOT NULL DEFAULT 'traslado_privado',
      price_1_2 REAL NOT NULL,
      price_3 REAL NOT NULL,
      price_4 REAL NOT NULL,
      price_5 REAL NOT NULL,
      price_6 REAL NOT NULL,
      roundtrip_discount_pct REAL NOT NULL DEFAULT 0,
      hourly_rate REAL NOT NULL DEFAULT 45,
      group_rate REAL NOT NULL DEFAULT 0,
      supplement_fee REAL NOT NULL DEFAULT 0,
      supplement_label_es TEXT NOT NULL DEFAULT '',
      supplement_label_en TEXT NOT NULL DEFAULT '',
      notes_es TEXT NOT NULL DEFAULT '',
      notes_en TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title_es TEXT NOT NULL,
      title_en TEXT NOT NULL,
      description_es TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL DEFAULT 'percent',
      discount_value REAL NOT NULL DEFAULT 0,
      valid_until TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT UNIQUE NOT NULL,
      service_type TEXT NOT NULL,
      trip_mode TEXT NOT NULL DEFAULT 'one_way',
      hours_requested INTEGER NOT NULL DEFAULT 0,
      origin_type TEXT NOT NULL DEFAULT '',
      origin_name TEXT NOT NULL,
      destination_type TEXT NOT NULL DEFAULT '',
      destination_name TEXT NOT NULL,
      pickup_date TEXT NOT NULL,
      pickup_time TEXT NOT NULL,
      passengers INTEGER NOT NULL DEFAULT 1,
      luggage INTEGER NOT NULL DEFAULT 1,
      flight_number TEXT NOT NULL DEFAULT '',
      client_name TEXT NOT NULL,
      client_country TEXT NOT NULL DEFAULT '',
      client_email TEXT NOT NULL,
      client_phone TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      vehicle_id INTEGER,
      vehicle_name TEXT NOT NULL DEFAULT '',
      promo_code TEXT NOT NULL DEFAULT '',
      discount_amount REAL NOT NULL DEFAULT 0,
      quoted_price REAL,
      requires_quote INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'Efectivo',
      payment_mode TEXT NOT NULL DEFAULT 'arrival',
      deposit_amount REAL NOT NULL DEFAULT 0,
      balance_due REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      status TEXT NOT NULL DEFAULT 'pendiente',
      modification_request TEXT NOT NULL DEFAULT '',
      cancellation_reason TEXT NOT NULL DEFAULT '',
      email_sent INTEGER NOT NULL DEFAULT 0,
      language TEXT NOT NULL DEFAULT 'es',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'nuevo',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedIfEmpty();

  // Replace initial placeholder SUV image with owner's real vehicle photograph if still present
  const oldSuv = '/src/assets/images/hero_panama_vip_suv_1796005840331.jpg';
  const realSuv = '/assets/aistudio/file_000000003ddc820eba3ddcc361f98f73_df74bfd2.png';
  db.prepare('UPDATE vehicles SET image_url = ? WHERE image_url = ?').run(realSuv, oldSuv);
  db.prepare('UPDATE hotels SET image_url = ? WHERE image_url = ?').run(realSuv, oldSuv);
  db.prepare('UPDATE destinations SET image_url = ? WHERE image_url = ?').run(realSuv, oldSuv);
  db.prepare('UPDATE tours SET image_url = ? WHERE image_url = ?').run(realSuv, oldSuv);
}

function seedIfEmpty() {
  const settingsCount = (db.prepare('SELECT COUNT(*) as c FROM settings').get() as { c: number }).c;
  if (settingsCount === 0) {
    const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
    const tx = db.transaction(() => {
      for (const [k, v] of Object.entries(SEED_SETTINGS)) {
        insertSetting.run(k, String(v));
      }
    });
    tx();
  }

  const vehiclesCount = (db.prepare('SELECT COUNT(*) as c FROM vehicles').get() as { c: number }).c;
  if (vehiclesCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO vehicles (name, brand_model, year, drivetrain, interior_es, interior_en, features_es, features_en, max_passengers, max_luggage, image_url, is_primary, active, sort_order)
      VALUES (@name, @brand_model, @year, @drivetrain, @interior_es, @interior_en, @features_es, @features_en, @max_passengers, @max_luggage, @image_url, @is_primary, @active, @sort_order)
    `);
    db.transaction(() => {
      for (const v of SEED_VEHICLES) stmt.run(v);
    })();
  }

  const servicesCount = (db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number }).c;
  if (servicesCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO services (service_key, title_es, title_en, description_es, description_en, active, sort_order)
      VALUES (@service_key, @title_es, @title_en, @description_es, @description_en, @active, @sort_order)
    `);
    db.transaction(() => {
      for (const s of SEED_SERVICES) stmt.run(s);
    })();
  }

  const airportsCount = (db.prepare('SELECT COUNT(*) as c FROM airports').get() as { c: number }).c;
  if (airportsCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO airports (code, name_es, name_en, city, province, description_es, description_en, active)
      VALUES (@code, @name_es, @name_en, @city, @province, @description_es, @description_en, @active)
    `);
    db.transaction(() => {
      for (const a of SEED_AIRPORTS) stmt.run(a);
    })();
  }

  const portsCount = (db.prepare('SELECT COUNT(*) as c FROM ports').get() as { c: number }).c;
  if (portsCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO ports (name_es, name_en, city, province, port_type, description_es, description_en, active)
      VALUES (@name_es, @name_en, @city, @province, @port_type, @description_es, @description_en, @active)
    `);
    db.transaction(() => {
      for (const p of SEED_PORTS) stmt.run(p);
    })();
  }

  const hotelsCount = (db.prepare('SELECT COUNT(*) as c FROM hotels').get() as { c: number }).c;
  if (hotelsCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO hotels (name, province, city, zone, address, category, image_url, active)
      VALUES (@name, @province, @city, @zone, @address, @category, @image_url, @active)
    `);
    db.transaction(() => {
      for (const h of SEED_HOTELS) stmt.run(h);
    })();
  }

  const destCount = (db.prepare('SELECT COUNT(*) as c FROM destinations').get() as { c: number }).c;
  if (destCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO destinations (slug, name_es, name_en, region, province, description_es, description_en, highlights_es, highlights_en, image_url, featured, active)
      VALUES (@slug, @name_es, @name_en, @region, @province, @description_es, @description_en, @highlights_es, @highlights_en, @image_url, @featured, @active)
    `);
    db.transaction(() => {
      for (const d of SEED_DESTINATIONS) stmt.run(d);
    })();
  }

  const toursCount = (db.prepare('SELECT COUNT(*) as c FROM tours').get() as { c: number }).c;
  if (toursCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO tours (slug, title_es, title_en, summary_es, summary_en, itinerary_es, itinerary_en, duration_hours, base_price_1_2, extra_passenger_price, max_passengers, image_url, highlights_es, highlights_en, active, sort_order)
      VALUES (@slug, @title_es, @title_en, @summary_es, @summary_en, @itinerary_es, @itinerary_en, @duration_hours, @base_price_1_2, @extra_passenger_price, @max_passengers, @image_url, @highlights_es, @highlights_en, @active, @sort_order)
    `);
    db.transaction(() => {
      for (const t of SEED_TOURS) stmt.run(t);
    })();
  }

  const ratesCount = (db.prepare('SELECT COUNT(*) as c FROM rates').get() as { c: number }).c;
  if (ratesCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO rates (origin_key, origin_label_es, origin_label_en, destination_key, destination_label_es, destination_label_en, service_type, price_1_2, price_3, price_4, price_5, price_6, roundtrip_discount_pct, hourly_rate, group_rate, supplement_fee, supplement_label_es, supplement_label_en, notes_es, notes_en, active)
      VALUES (@origin_key, @origin_label_es, @origin_label_en, @destination_key, @destination_label_es, @destination_label_en, @service_type, @price_1_2, @price_3, @price_4, @price_5, @price_6, @roundtrip_discount_pct, @hourly_rate, @group_rate, @supplement_fee, @supplement_label_es, @supplement_label_en, @notes_es, @notes_en, @active)
    `);
    db.transaction(() => {
      for (const r of SEED_RATES) stmt.run(r);
    })();
  }

  const promosCount = (db.prepare('SELECT COUNT(*) as c FROM promotions').get() as { c: number }).c;
  if (promosCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO promotions (code, title_es, title_en, description_es, description_en, discount_type, discount_value, valid_until, active)
      VALUES (@code, @title_es, @title_en, @description_es, @description_en, @discount_type, @discount_value, @valid_until, @active)
    `);
    db.transaction(() => {
      for (const p of SEED_PROMOTIONS) stmt.run(p);
    })();
  }
}

export function getSettings(): SiteSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    ...SEED_SETTINGS,
    ...map,
    deposit_percent: Number(map.deposit_percent ?? SEED_SETTINGS.deposit_percent) || 30,
  };
}

export function updateSettings(updates: Partial<SiteSettings>) {
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  db.transaction(() => {
    for (const [k, v] of Object.entries(updates)) {
      if (k in SEED_SETTINGS && v !== undefined) {
        stmt.run(k, String(v));
      }
    }
  })();
}

// Password hashing using Node built-in scrypt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

// Map human-readable place names to canonical route keys strictly without guessing cross-routes
function resolveLocationKey(locationName: string, locationType?: string): string {
  const lower = locationName.trim().toLowerCase();
  if (!lower) return '';

  // Airports
  if (lower.includes('tocumen') || lower.includes('(pty)') || lower === 'pty') return 'pty';
  if (lower.includes('albrook') || lower.includes('(pac)') || lower === 'pac') return 'pac';
  if (lower.includes('scarlett') || lower.includes('río hato') || lower.includes('(rih)')) {
    if (lower.includes('aeropuerto') || lower.includes('airport') || lower.includes('rih')) return 'rih';
  }
  if (lower.includes('panamá pacífico') || lower.includes('panama pacifico') || lower.includes('(blb)')) return 'blb';
  if (lower.includes('malek') || lower.includes('(dav)')) return 'dav';
  if (lower.includes('changuinola') || lower.includes('(ctd)')) return 'ctd';
  if (lower.includes('bocas del toro') && (lower.includes('aeropuerto') || lower.includes('airport') || lower.includes('boc'))) return 'boc';

  // Ports & Terminals
  if (lower.includes('colón 2000') || lower.includes('colon 2000')) return 'colon_2000';
  if (lower.includes('amador') && (lower.includes('crucero') || lower.includes('cruise') || lower.includes('fuerte'))) return 'amador_cruise';
  if (lower.includes('puerto de balboa') || lower.includes('port of balboa')) return 'balboa_port';
  if (lower.includes('puerto de cristóbal') || lower.includes('port of cristobal')) return 'cristobal_port';
  if (lower.includes('zona libre')) return 'zona_libre_colon';

  // Playa Bonita / Veracruz
  if (lower.includes('playa bonita')) return 'playa_bonita';

  // Coronado
  if (lower.includes('coronado')) return 'coronado';

  // Buenaventura / Playa Blanca / Bijao / Farallón / Santa Clara
  if (
    lower.includes('buenaventura') ||
    lower.includes('playa blanca') ||
    lower.includes('decameron') ||
    lower.includes('bijao') ||
    lower.includes('farallón') ||
    lower.includes('farallon')
  ) {
    return 'buenaventura';
  }

  // Check if it is an exact hotel in Ciudad de Panamá in DB
  const hotel = db
    .prepare('SELECT city, zone FROM hotels WHERE lower(name) = lower(?) AND active = 1')
    .get(locationName.trim()) as { city: string; zone: string } | undefined;

  if (hotel) {
    if (hotel.zone.toLowerCase().includes('playa bonita')) return 'playa_bonita';
    if (hotel.city === 'Ciudad de Panamá') return 'panama_city_hotels';
    if (hotel.city === 'Coronado') return 'coronado';
    if (hotel.city === 'Río Hato' || hotel.zone.toLowerCase().includes('buenaventura')) return 'buenaventura';
    if (hotel.zone.toLowerCase().includes('colón 2000')) return 'colon_2000';
    return `hotel:${lower}`;
  }

  if (
    lower === 'hoteles de ciudad de panamá' ||
    lower === 'panama city hotels' ||
    (locationType === 'hotel' && lower.includes('panamá'))
  ) {
    if (lower.includes('ciudad de panamá') || lower.includes('panama city')) return 'panama_city_hotels';
  }

  return `custom:${lower}`;
}

export function calculateQuote(params: {
  originName: string;
  originType?: string;
  destinationName: string;
  destinationType?: string;
  passengers: number;
  tripMode?: 'one_way' | 'round_trip' | 'hourly' | 'tour';
  hoursRequested?: number;
  tourSlug?: string;
  promoCode?: string;
  paymentMode?: 'full' | 'deposit' | 'arrival';
}): QuoteCalculation {
  const settings = getSettings();
  const pax = Math.max(1, Math.min(50, Number(params.passengers) || 1));
  const tripMode = params.tripMode || 'one_way';
  const depositPct = settings.deposit_percent / 100;

  let basePrice: number | null = null;
  let supplementFee = 0;
  let supplementLabelEs = '';
  let supplementLabelEn = '';
  let rateId: number | null = null;
  let notesEs = '';
  let notesEn = '';
  let roundtripDiscountPct = 0;

  if (tripMode === 'tour' && params.tourSlug) {
    const tour = db.prepare('SELECT * FROM tours WHERE slug = ? AND active = 1').get(params.tourSlug) as Tour | undefined;
    if (tour) {
      const extraPax = Math.max(0, pax - 2);
      basePrice = tour.base_price_1_2 + extraPax * tour.extra_passenger_price;
      notesEs = `${tour.title_es} (${tour.duration_hours} horas)`;
      notesEn = `${tour.title_en} (${tour.duration_hours} hours)`;
    }
  } else if (tripMode === 'hourly') {
    const hours = Math.max(2, Number(params.hoursRequested) || 3);
    const defaultHourly = 45;
    basePrice = hours * defaultHourly;
    notesEs = `Servicio ejecutivo por horas (${hours} h × $${defaultHourly}/h)`;
    notesEn = `Hourly executive chauffeur (${hours} hrs × $${defaultHourly}/hr)`;
  } else {
    const originKey = resolveLocationKey(params.originName, params.originType);
    const destKey = resolveLocationKey(params.destinationName, params.destinationType);

    // Strictly match exact configured route (never apply unrelated routes!)
    const rate = db
      .prepare(
        `SELECT * FROM rates
         WHERE active = 1
           AND (
             (lower(origin_key) = lower(?) AND lower(destination_key) = lower(?))
             OR (lower(origin_label_es) = lower(?) AND lower(destination_label_es) = lower(?))
             OR (lower(origin_label_en) = lower(?) AND lower(destination_label_en) = lower(?))
           )
         LIMIT 1`
      )
      .get(
        originKey,
        destKey,
        params.originName.trim(),
        params.destinationName.trim(),
        params.originName.trim(),
        params.destinationName.trim()
      ) as Rate | undefined;

    if (rate) {
      rateId = rate.id;
      roundtripDiscountPct = rate.roundtrip_discount_pct || 0;
      supplementFee = rate.supplement_fee || 0;
      supplementLabelEs = rate.supplement_label_es || '';
      supplementLabelEn = rate.supplement_label_en || '';
      notesEs = rate.notes_es || '';
      notesEn = rate.notes_en || '';

      if (pax <= 2) basePrice = rate.price_1_2;
      else if (pax === 3) basePrice = rate.price_3;
      else if (pax === 4) basePrice = rate.price_4;
      else if (pax === 5) basePrice = rate.price_5;
      else if (pax === 6) basePrice = rate.price_6;
      else basePrice = rate.group_rate > 0 ? rate.group_rate : null;

      if (basePrice !== null && tripMode === 'round_trip') {
        const doubled = basePrice * 2;
        basePrice = Math.round(doubled * (1 - roundtripDiscountPct / 100) * 100) / 100;
      }
    }
  }

  if (basePrice === null) {
    return {
      found: false,
      requiresQuote: true,
      basePrice: null,
      supplementFee: 0,
      supplementLabelEs: '',
      supplementLabelEn: '',
      discountAmount: 0,
      finalPrice: null,
      depositAmount: 0,
      balanceDue: 0,
      rateId: null,
      promoApplied: null,
      notesEs: 'Ruta personalizada o grupo especial. Solicite su cotización VIP inmediata.',
      notesEn: 'Custom route or special group size. Request your instant VIP quote.',
    };
  }

  let discountAmount = 0;
  let promoApplied: string | null = null;
  if (params.promoCode && params.promoCode.trim()) {
    const today = new Date().toISOString().slice(0, 10);
    const promo = db
      .prepare('SELECT * FROM promotions WHERE upper(code) = upper(?) AND active = 1')
      .get(params.promoCode.trim()) as Promotion | undefined;
    if (promo && (!promo.valid_until || promo.valid_until >= today)) {
      promoApplied = promo.code;
      if (promo.discount_type === 'percent') {
        discountAmount = Math.round(((basePrice + supplementFee) * promo.discount_value) / 100 * 100) / 100;
      } else {
        discountAmount = Math.min(basePrice + supplementFee, promo.discount_value);
      }
    }
  }

  const finalPrice = Math.max(0, Math.round((basePrice + supplementFee - discountAmount) * 100) / 100);
  const paymentMode = params.paymentMode || 'arrival';
  let depositAmount = 0;
  let balanceDue = finalPrice;

  if (paymentMode === 'full') {
    depositAmount = finalPrice;
    balanceDue = 0;
  } else if (paymentMode === 'deposit') {
    depositAmount = Math.round(finalPrice * depositPct * 100) / 100;
    balanceDue = Math.round((finalPrice - depositAmount) * 100) / 100;
  }

  return {
    found: true,
    requiresQuote: false,
    basePrice,
    supplementFee,
    supplementLabelEs,
    supplementLabelEn,
    discountAmount,
    finalPrice,
    depositAmount,
    balanceDue,
    rateId,
    promoApplied,
    notesEs,
    notesEn,
  };
}

export function generateUniqueBookingCode(): string {
  for (let i = 0; i < 10; i++) {
    const code = `HG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const exists = db.prepare('SELECT id FROM bookings WHERE booking_code = ?').get(code);
    if (!exists) return code;
  }
  return `HG-${Date.now().toString(36).toUpperCase()}`;
}

export function getFullBackupSnapshot() {
  return {
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    vehicles: db.prepare('SELECT * FROM vehicles').all() as Vehicle[],
    services: db.prepare('SELECT * FROM services').all() as ServiceItem[],
    airports: db.prepare('SELECT * FROM airports').all() as Airport[],
    ports: db.prepare('SELECT * FROM ports').all() as Port[],
    hotels: db.prepare('SELECT * FROM hotels').all() as Hotel[],
    destinations: db.prepare('SELECT * FROM destinations').all() as Destination[],
    tours: db.prepare('SELECT * FROM tours').all() as Tour[],
    rates: db.prepare('SELECT * FROM rates').all() as Rate[],
    promotions: db.prepare('SELECT * FROM promotions').all() as Promotion[],
    bookings: db.prepare('SELECT * FROM bookings').all() as Booking[],
    inquiries: db.prepare('SELECT * FROM inquiries').all(),
    adminUsers: (db.prepare('SELECT id, username, full_name, email, role, active, created_at FROM admin_users').all() as AdminUser[]),
  };
}
