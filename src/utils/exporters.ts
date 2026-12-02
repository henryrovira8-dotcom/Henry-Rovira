import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Booking, Hotel, Lang } from '../shared/types';

export function exportBookingVoucherPDF(booking: Booking, lang: Lang) {
  const doc = new jsPDF();
  const isEn = lang === 'en';

  doc.setFillColor(10, 10, 11);
  doc.rect(0, 0, 210, 38, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(18);
  doc.text('H.G. TRAVEL & TOURS PANAMÁ', 14, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(isEn ? 'VIP Private Transportation Voucher' : 'Comprobante de Reserva VIP', 14, 26);
  doc.text(`WhatsApp: +507 6893-8639  |  RUC: 4-705-1452 DV 83`, 14, 32);

  doc.setTextColor(20, 20, 24);
  doc.setFontSize(13);
  doc.text(`${isEn ? 'Booking Code' : 'Código de Reserva'}: ${booking.booking_code}`, 14, 50);

  const rows = [
    [isEn ? 'Status' : 'Estado', booking.status.toUpperCase()],
    [isEn ? 'Client' : 'Cliente', `${booking.client_name} (${booking.client_country || 'N/A'})`],
    [isEn ? 'Contact' : 'Contacto', `${booking.client_email} | ${booking.client_phone}`],
    [isEn ? 'Pickup Origin' : 'Origen', booking.origin_name],
    [isEn ? 'Destination' : 'Destino', booking.destination_name],
    [isEn ? 'Date & Time' : 'Fecha y Hora', `${booking.pickup_date} · ${booking.pickup_time}`],
    [isEn ? 'Passengers / Luggage' : 'Pasajeros / Maletas', `${booking.passengers} / ${booking.luggage}`],
    [isEn ? 'Flight' : 'Vuelo', booking.flight_number || 'N/A'],
    [isEn ? 'Vehicle' : 'Vehículo', booking.vehicle_name || 'GAC GS8 2026 4WD'],
    [
      isEn ? 'Total Fare' : 'Tarifa Total',
      booking.requires_quote ? (isEn ? 'Pending Quote' : 'Por Cotizar') : `$${Number(booking.quoted_price || 0).toFixed(2)} USD`,
    ],
    [isEn ? 'Payment Method' : 'Método de Pago', `${booking.payment_method} (${booking.payment_mode})`],
    [isEn ? 'Notes' : 'Observaciones', booking.notes || '-'],
  ];

  autoTable(doc, {
    startY: 56,
    head: [[isEn ? 'Field' : 'Campo', isEn ? 'Details' : 'Detalle']],
    body: rows,
    headStyles: { fillColor: [20, 20, 24], textColor: [212, 175, 55] },
    styles: { fontSize: 9.5 },
  });

  doc.save(`HGTravel-${booking.booking_code}.pdf`);
}

export function exportBookingsExcel(bookings: Booking[]) {
  const sheetData = bookings.map((b) => ({
    Codigo: b.booking_code,
    Estado: b.status,
    Cliente: b.client_name,
    Pais: b.client_country,
    Email: b.client_email,
    Telefono: b.client_phone,
    Origen: b.origin_name,
    Destino: b.destination_name,
    Fecha: b.pickup_date,
    Hora: b.pickup_time,
    Pasajeros: b.passengers,
    Maletas: b.luggage,
    Vuelo: b.flight_number,
    Vehiculo: b.vehicle_name,
    Tarifa_USD: b.requires_quote ? 'Por Cotizar' : Number(b.quoted_price || 0),
    Metodo_Pago: b.payment_method,
    Estado_Pago: b.payment_status,
    Creado: b.created_at,
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sheetData);
  XLSX.utils.book_append_sheet(wb, ws, 'Reservas');
  XLSX.writeFile(wb, `HGTravel-Reservas-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportBookingsPDF(bookings: Booking[]) {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFillColor(10, 10, 11);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(15);
  doc.text('H.G. TRAVEL & TOURS PANAMÁ — Reporte Ejecutivo de Reservas', 14, 16);

  autoTable(doc, {
    startY: 32,
    head: [['Código', 'Fecha', 'Cliente', 'Origen', 'Destino', 'Pax', 'Tarifa USD', 'Pago', 'Estado']],
    body: bookings.map((b) => [
      b.booking_code,
      `${b.pickup_date} ${b.pickup_time}`,
      b.client_name,
      b.origin_name,
      b.destination_name,
      String(b.passengers),
      b.requires_quote ? 'Cotizar' : `$${Number(b.quoted_price || 0).toFixed(2)}`,
      b.payment_method,
      b.status,
    ]),
    headStyles: { fillColor: [20, 20, 24], textColor: [212, 175, 55] },
    styles: { fontSize: 8 },
  });

  doc.save(`HGTravel-Reporte-Reservas-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportHotelsExcel(hotels: Hotel[]) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(
    hotels.map((h) => ({
      ID: h.id,
      Nombre: h.name,
      Provincia: h.province,
      Ciudad: h.city,
      Zona: h.zone,
      Direccion: h.address,
      Categoria: h.category,
      Activo: h.active ? 'Sí' : 'No',
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws, 'Hoteles');
  XLSX.writeFile(wb, `HGTravel-Hoteles-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
