import nodemailer from 'nodemailer';
import type { Booking, SiteSettings } from '../shared/types.ts';

export async function sendBookingConfirmationEmail(
  booking: Booking,
  settings: SiteSettings,
  eventType: 'created' | 'confirmed' | 'cancelled' | 'updated'
): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user, pass },
    });

    const isEn = booking.language === 'en';
    const subjectMap = {
      created: isEn
        ? `Reservation Received ${booking.booking_code} — ${settings.business_name}`
        : `Reserva Recibida ${booking.booking_code} — ${settings.business_name}`,
      confirmed: isEn
        ? `Reservation Confirmed ${booking.booking_code} — ${settings.business_name}`
        : `Reserva Confirmada ${booking.booking_code} — ${settings.business_name}`,
      cancelled: isEn
        ? `Reservation Cancelled ${booking.booking_code} — ${settings.business_name}`
        : `Reserva Cancelada ${booking.booking_code} — ${settings.business_name}`,
      updated: isEn
        ? `Reservation Updated ${booking.booking_code} — ${settings.business_name}`
        : `Reserva Actualizada ${booking.booking_code} — ${settings.business_name}`,
    };

    const priceLine = booking.requires_quote
      ? isEn
        ? 'Custom VIP Quote Pending'
        : 'Cotización VIP Personalizada Pendiente'
      : `$${Number(booking.quoted_price || 0).toFixed(2)} USD`;

    const textBody = [
      `${settings.business_name} (${settings.brand_tagline_es})`,
      `Código / Code: ${booking.booking_code}`,
      `Estado / Status: ${booking.status.toUpperCase()}`,
      `Cliente / Client: ${booking.client_name}`,
      `Origen / Origin: ${booking.origin_name}`,
      `Destino / Destination: ${booking.destination_name}`,
      `Fecha y Hora / Date & Time: ${booking.pickup_date} ${booking.pickup_time}`,
      `Pasajeros / Passengers: ${booking.passengers} | Equipaje / Luggage: ${booking.luggage}`,
      `Vuelo / Flight: ${booking.flight_number || 'N/A'}`,
      `Tarifa / Price: ${priceLine}`,
      `Pago / Payment: ${booking.payment_method} (${booking.payment_mode})`,
      `WhatsApp: ${settings.whatsapp_number} (${settings.whatsapp_url})`,
    ].join('\n');

    await transporter.sendMail({
      from: process.env.SMTP_FROM || settings.email,
      to: booking.client_email,
      cc: settings.email,
      subject: subjectMap[eventType],
      text: textBody,
    });

    return true;
  } catch (err) {
    console.error('SMTP email dispatch warning:', err);
    return false;
  }
}
