import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Luggage,
  MessageCircle,
  Plane,
  Search,
  Tag,
  Users,
} from 'lucide-react';
import type {
  Airport,
  Booking,
  Destination,
  Hotel,
  Lang,
  PaymentMethod,
  PaymentMode,
  Port,
  QuoteCalculation,
  SiteSettings,
  Tour,
} from '../shared/types';
import { UI_COPY } from '../i18n/translations';
import { SearchablePlaceSelect } from './SearchablePlaceSelect';
import { exportBookingVoucherPDF } from '../utils/exporters';

interface QuoteAndBookingSectionProps {
  lang: Lang;
  settings: SiteSettings;
  airports: Airport[];
  ports: Port[];
  hotels: Hotel[];
  destinations: Destination[];
  tours: Tour[];
  prefillOrigin: { name: string; type: string } | null;
  prefillDestination: { name: string; type: string } | null;
  prefillTourSlug: string | null;
  onClearPrefill?: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Visa', 'Mastercard', 'American Express', 'Clave', 'Efectivo'];

export function QuoteAndBookingSection({
  lang,
  settings,
  airports,
  ports,
  hotels,
  destinations,
  tours,
  prefillOrigin,
  prefillDestination,
  prefillTourSlug,
}: QuoteAndBookingSectionProps) {
  const t = UI_COPY[lang].quote;
  const s = UI_COPY[lang].sections;

  const [activeTab, setActiveTab] = useState<'new' | 'lookup'>('new');

  // Quote & Booking state
  const [tripMode, setTripMode] = useState<'one_way' | 'round_trip' | 'hourly' | 'tour'>('one_way');
  const [serviceType, setServiceType] = useState('traslado_aeropuerto');
  const [hoursRequested, setHoursRequested] = useState(4);
  const [selectedTourSlug, setSelectedTourSlug] = useState(tours[0]?.slug || 'panama-clasico');

  const [originName, setOriginName] = useState('Aeropuerto Internacional de Tocumen (PTY)');
  const [originType, setOriginType] = useState('airport');
  const [customOrigin, setCustomOrigin] = useState(false);

  const [destinationName, setDestinationName] = useState('Hotel Riu Plaza Panamá');
  const [destinationType, setDestinationType] = useState('hotel');
  const [customDest, setCustomDest] = useState(false);

  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [pickupTime, setPickupTime] = useState('14:00');
  const [passengers, setPassengers] = useState(2);
  const [luggage, setLuggage] = useState(2);
  const [flightNumber, setFlightNumber] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');

  const [clientName, setClientName] = useState('');
  const [clientCountry, setClientCountry] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Visa');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('arrival');

  const [quote, setQuote] = useState<QuoteCalculation | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<{
    booking: Booking;
    emailSent: boolean;
    gatewayConfigured: boolean;
    gatewayUrl: string | null;
  } | null>(null);

  // Lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<Booking | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [modMode, setModMode] = useState<'modify' | 'cancel' | null>(null);
  const [modMessage, setModMessage] = useState('');
  const [modEmail, setModEmail] = useState('');
  const [modSuccess, setModSuccess] = useState('');

  // Handle external prefills from directories/map
  useEffect(() => {
    if (prefillOrigin) {
      setActiveTab('new');
      setTripMode('one_way');
      setCustomOrigin(false);
      setOriginName(prefillOrigin.name);
      setOriginType(prefillOrigin.type);
    }
  }, [prefillOrigin]);

  useEffect(() => {
    if (prefillDestination) {
      setActiveTab('new');
      setTripMode('one_way');
      setCustomDest(false);
      setDestinationName(prefillDestination.name);
      setDestinationType(prefillDestination.type);
    }
  }, [prefillDestination]);

  useEffect(() => {
    if (prefillTourSlug) {
      setActiveTab('new');
      setTripMode('tour');
      setServiceType('tour_privado');
      setSelectedTourSlug(prefillTourSlug);
      const found = tours.find((tr) => tr.slug === prefillTourSlug);
      if (found) {
        setDestinationName(lang === 'en' ? found.title_en : found.title_es);
        setDestinationType('tour');
      }
    }
  }, [prefillTourSlug, tours, lang]);

  // Live calculate quote whenever route/pax/mode/promo changes
  useEffect(() => {
    let cancelled = false;
    const fetchQuote = async () => {
      setLoadingQuote(true);
      try {
        const res = await fetch('/api/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originName,
            originType,
            destinationName:
              tripMode === 'tour'
                ? tours.find((tr) => tr.slug === selectedTourSlug)?.title_es || destinationName
                : destinationName,
            destinationType,
            passengers,
            tripMode,
            hoursRequested,
            tourSlug: selectedTourSlug,
            promoCode: appliedPromo,
            paymentMode,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as QuoteCalculation;
          if (!cancelled) setQuote(data);
        }
      } catch {
        // ignore transient network error
      } finally {
        if (!cancelled) setLoadingQuote(false);
      }
    };
    fetchQuote();
    return () => {
      cancelled = true;
    };
  }, [originName, originType, destinationName, destinationType, passengers, tripMode, hoursRequested, selectedTourSlug, appliedPromo, paymentMode, tours]);

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!originName.trim() || !destinationName.trim()) {
      setSubmitError(lang === 'en' ? 'Please select pickup and drop-off locations.' : 'Seleccione origen y destino.');
      return;
    }
    if (!clientName.trim() || !clientEmail.trim() || !clientPhone.trim()) {
      setSubmitError(
        lang === 'en'
          ? 'Please complete your name, email, and phone number.'
          : 'Complete su nombre, correo electrónico y teléfono.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const selectedTour = tours.find((tr) => tr.slug === selectedTourSlug);
      const effectiveDest =
        tripMode === 'tour' && selectedTour
          ? lang === 'en'
            ? selectedTour.title_en
            : selectedTour.title_es
          : destinationName;

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          tripMode,
          hoursRequested,
          tourSlug: selectedTourSlug,
          originType,
          originName,
          destinationType: tripMode === 'tour' ? 'tour' : destinationType,
          destinationName: effectiveDest,
          pickupDate,
          pickupTime,
          passengers,
          luggage,
          flightNumber,
          clientName,
          clientCountry,
          clientEmail,
          clientPhone,
          notes,
          promoCode: appliedPromo,
          paymentMethod,
          paymentMode,
          language: lang,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Error');
        return;
      }
      setConfirmedBooking(data);
    } catch {
      setSubmitError(lang === 'en' ? 'Connection error. Please try again.' : 'Error de conexión. Intente nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setModSuccess('');
    setLookupResult(null);
    if (!lookupCode.trim()) return;
    setLookupLoading(true);
    try {
      const res = await fetch(`/api/bookings/lookup?code=${encodeURIComponent(lookupCode.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupError(
          lang === 'en' ? 'Booking code not found.' : 'No se encontró ninguna reserva con ese código.'
        );
      } else {
        setLookupResult(data.booking);
        setModEmail(data.booking.client_email);
      }
    } catch {
      setLookupError(lang === 'en' ? 'Lookup failed.' : 'Error al consultar.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSendBookingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupResult || !modMode) return;
    setModSuccess('');
    const res = await fetch(`/api/bookings/${encodeURIComponent(lookupResult.booking_code)}/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: modMode,
        message: modMessage,
        clientEmail: modEmail,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setLookupResult(data.booking);
      setModMode(null);
      setModMessage('');
      setModSuccess(
        lang === 'en'
          ? 'Your request has been recorded and our team notified.'
          : 'Su solicitud ha sido registrada correctamente en el sistema.'
      );
    }
  };

  const buildWhatsappBookingLink = (b: Booking) => {
    const priceTxt = b.requires_quote ? 'Solicitar cotización' : `$${Number(b.quoted_price || 0).toFixed(2)} USD`;
    const msg =
      lang === 'en'
        ? `Hello H.G. Travel & Tours Panama, I just submitted booking ${b.booking_code}:\n• Client: ${b.client_name}\n• Route: ${b.origin_name} -> ${b.destination_name}\n• Date/Time: ${b.pickup_date} ${b.pickup_time}\n• Passengers: ${b.passengers} | Luggage: ${b.luggage}\n• Fare: ${priceTxt}\n• Payment: ${b.payment_method}`
        : `Hola H.G. Travel & Tours Panamá, acabo de registrar la reserva ${b.booking_code}:\n• Cliente: ${b.client_name}\n• Ruta: ${b.origin_name} -> ${b.destination_name}\n• Fecha/Hora: ${b.pickup_date} ${b.pickup_time}\n• Pasajeros: ${b.passengers} | Maletas: ${b.luggage}\n• Tarifa: ${priceTxt}\n• Pago: ${b.payment_method}`;
    return `${settings.whatsapp_url}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <section id="reservar" className="py-20 border-t border-white/10 bg-[#0A0A0B]">
      <div id="traslados" className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
              {lang === 'en' ? 'Private Transfers & Reservations' : 'Sistema de Traslados y Reservas'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {s.quoteTitle}
            </h2>
            <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{s.quoteSubtitle}</p>
          </div>

          <div className="inline-flex p-1 bg-[#121215] border border-white/10 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'new' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#B8C0CC] hover:text-white'
              }`}
            >
              {t.tabNew}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lookup')}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'lookup' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#B8C0CC] hover:text-white'
              }`}
            >
              {t.tabLookup}
            </button>
          </div>
        </div>

        {activeTab === 'lookup' ? (
          <div className="bg-[#121215] border border-white/10 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto">
            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                  placeholder={t.lookupPlaceholder}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-6 py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold rounded-lg hover:bg-[#F3D16B] transition-colors whitespace-nowrap shrink-0"
              >
                {t.lookupBtn}
              </button>
            </form>

            {lookupError && (
              <p className="mt-4 text-sm text-red-400">{lookupError}</p>
            )}

            {modSuccess && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
                {modSuccess}
              </div>
            )}

            {lookupResult && (
              <div className="mt-6 pt-6 border-t border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-[#B8C0CC]">{t.bookingCodeLabel}</span>
                    <div className="font-mono text-xl font-semibold text-[#F3D16B]">{lookupResult.booking_code}</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#B8C0CC]">{lang === 'en' ? 'Status' : 'Estado'}</span>
                    <div className="text-sm font-semibold text-white">
                      {t.statusLabels[lookupResult.status] || lookupResult.status}
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-sm bg-[#0A0A0B] p-4 rounded-lg border border-white/10">
                  <div>
                    <div className="text-xs text-[#B8C0CC]">{t.origin}</div>
                    <div className="text-white font-medium">{lookupResult.origin_name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#B8C0CC]">{t.destination}</div>
                    <div className="text-white font-medium">{lookupResult.destination_name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#B8C0CC]">{t.date} &amp; {t.time}</div>
                    <div className="text-white font-mono tabular-nums">
                      {lookupResult.pickup_date} · {lookupResult.pickup_time}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#B8C0CC]">{t.estimatedTotal}</div>
                    <div className="text-[#F3D16B] font-mono font-semibold tabular-nums">
                      {lookupResult.requires_quote
                        ? t.requestQuoteLabel
                        : `$${Number(lookupResult.quoted_price || 0).toFixed(2)} USD`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => exportBookingVoucherPDF(lookupResult, lang)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-white/20 text-white rounded-lg hover:border-[#D4AF37] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{t.downloadVoucher}</span>
                  </button>
                  {lookupResult.status !== 'cancelada' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setModMode('modify')}
                        className="px-4 py-2 text-xs font-semibold border border-[#D4AF37]/40 text-[#F3D16B] rounded-lg hover:bg-[#D4AF37]/10 transition-colors"
                      >
                        {t.requestModBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setModMode('cancel')}
                        className="px-4 py-2 text-xs font-semibold border border-red-500/40 text-red-300 rounded-lg hover:bg-red-500/10 transition-colors"
                      >
                        {t.requestCancelBtn}
                      </button>
                    </>
                  )}
                </div>

                {modMode && (
                  <form onSubmit={handleSendBookingRequest} className="p-4 bg-[#0A0A0B] border border-white/10 rounded-lg space-y-3">
                    <div className="text-xs font-semibold text-[#D4AF37]">
                      {modMode === 'cancel' ? t.requestCancelBtn : t.requestModBtn}
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={modMessage}
                      onChange={(e) => setModMessage(e.target.value)}
                      placeholder={t.modPlaceholder}
                      className="w-full p-3 bg-[#121215] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-semibold rounded-lg hover:bg-[#F3D16B]"
                      >
                        {t.sendRequestBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setModMode(null)}
                        className="px-4 py-2 text-xs text-[#B8C0CC] hover:text-white"
                      >
                        {lang === 'en' ? 'Close' : 'Cerrar'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        ) : confirmedBooking ? (
          <div className="bg-[#121215] border border-[#D4AF37]/40 rounded-xl p-6 sm:p-10 max-w-3xl mx-auto">
            <div className="flex items-start gap-4 mb-6">
              <CheckCircle2 className="w-8 h-8 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-2xl sm:text-3xl text-white">{t.bookingConfirmedTitle}</h3>
                <p className="text-sm text-[#B8C0CC] mt-1">
                  {confirmedBooking.emailSent
                    ? lang === 'en'
                      ? 'Confirmation email dispatched to your inbox.'
                      : 'Confirmación enviada a su correo electrónico.'
                    : lang === 'en'
                      ? 'Saved securely in our system. Send your WhatsApp confirmation for immediate driver dispatch.'
                      : 'Guardada en nuestra base de datos. Envíe la notificación por WhatsApp para coordinación inmediata.'}
                </p>
              </div>
            </div>

            <div className="bg-[#0A0A0B] border border-white/10 rounded-lg p-5 mb-6 grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-[#B8C0CC]">{t.bookingCodeLabel}</span>
                <div className="font-mono text-2xl font-bold text-[#F3D16B]">{confirmedBooking.booking.booking_code}</div>
              </div>
              <div>
                <span className="text-xs text-[#B8C0CC]">{t.estimatedTotal}</span>
                <div className="font-mono text-2xl font-bold text-white tabular-nums">
                  {confirmedBooking.booking.requires_quote
                    ? t.requestQuoteLabel
                    : `$${Number(confirmedBooking.booking.quoted_price || 0).toFixed(2)} USD`}
                </div>
              </div>
              <div>
                <span className="text-xs text-[#B8C0CC]">{t.origin}</span>
                <div className="text-white">{confirmedBooking.booking.origin_name}</div>
              </div>
              <div>
                <span className="text-xs text-[#B8C0CC]">{t.destination}</span>
                <div className="text-white">{confirmedBooking.booking.destination_name}</div>
              </div>
              <div>
                <span className="text-xs text-[#B8C0CC]">{t.date} &amp; {t.time}</span>
                <div className="text-white font-mono">
                  {confirmedBooking.booking.pickup_date} · {confirmedBooking.booking.pickup_time}
                </div>
              </div>
              <div>
                <span className="text-xs text-[#B8C0CC]">{t.paymentMethod}</span>
                <div className="text-white">
                  {confirmedBooking.booking.payment_method} ({confirmedBooking.booking.payment_mode})
                </div>
              </div>
            </div>

            {confirmedBooking.gatewayConfigured && confirmedBooking.gatewayUrl && confirmedBooking.booking.payment_mode !== 'arrival' && (
              <div className="mb-6 p-4 bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#F3D16B]">
                  {lang === 'en'
                    ? 'Complete your online payment via the configured payment gateway:'
                    : 'Complete su pago en línea mediante la pasarela configurada:'}
                </span>
                <a
                  href={confirmedBooking.gatewayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-semibold rounded-lg"
                >
                  {lang === 'en' ? 'Proceed to Payment Gateway' : 'Ir a Pasarela de Pago'}
                </a>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <a
                href={buildWhatsappBookingLink(confirmedBooking.booking)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#25D366] text-[#0A0A0B] text-sm font-semibold rounded-lg hover:brightness-110 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.sendWhatsappNotice}</span>
              </a>
              <button
                type="button"
                onClick={() => exportBookingVoucherPDF(confirmedBooking.booking, lang)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold rounded-lg hover:bg-[#F3D16B] transition"
              >
                <Download className="w-4 h-4" />
                <span>{t.downloadVoucher}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                className="px-5 py-2.5 border border-white/20 text-white text-sm font-medium rounded-lg hover:border-[#D4AF37] transition"
              >
                {t.newBookingBtn}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitBooking} className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left 8 cols: Form Inputs */}
            <div className="lg:col-span-8 bg-[#121215] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6">
              {/* Trip Mode Selector */}
              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-2">{t.tripMode}</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ['one_way', t.oneWay],
                      ['round_trip', t.roundTrip],
                      ['hourly', t.hourly],
                      ['tour', t.tourMode],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTripMode(mode)}
                      className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                        tripMode === mode
                          ? 'bg-[#D4AF37] text-[#0A0A0B] border-[#D4AF37]'
                          : 'bg-[#0A0A0B] text-[#B8C0CC] border-white/10 hover:border-white/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Service Type & Conditional Tour/Hours */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.serviceType}</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  >
                    <option value="traslado_aeropuerto">{lang === 'en' ? 'Airport Transfer' : 'Traslado Aeroportuario'}</option>
                    <option value="traslado_privado">{lang === 'en' ? 'Private Transfer' : 'Traslado Privado'}</option>
                    <option value="traslado_hotel">{lang === 'en' ? 'Hotel Transfer' : 'Transporte a Hotel'}</option>
                    <option value="traslado_puerto">{lang === 'en' ? 'Cruise Port Transfer' : 'Transporte a Puerto / Crucero'}</option>
                    <option value="traslado_ejecutivo">{lang === 'en' ? 'Executive Chauffeur' : 'Traslado Ejecutivo'}</option>
                    <option value="tour_privado">{lang === 'en' ? 'Private Tour / Excursion' : 'Tour Privado / Excursión'}</option>
                  </select>
                </div>

                {tripMode === 'tour' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.selectTour}</label>
                    <select
                      value={selectedTourSlug}
                      onChange={(e) => setSelectedTourSlug(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    >
                      {tours.map((tr) => (
                        <option key={tr.id} value={tr.slug}>
                          {lang === 'en' ? tr.title_en : tr.title_es} (${tr.base_price_1_2})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : tripMode === 'hourly' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.hoursCount}</label>
                    <input
                      type="number"
                      min={2}
                      max={16}
                      value={hoursRequested}
                      onChange={(e) => setHoursRequested(Math.max(2, Number(e.target.value) || 2))}
                      className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.flightNumber}</label>
                    <div className="relative">
                      <Plane className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={flightNumber}
                        onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
                        placeholder="CM 218 / AA 959"
                        className="w-full pl-9 pr-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Origin & Destination Pickers */}
              <div className="grid sm:grid-cols-2 gap-4">
                <SearchablePlaceSelect
                  lang={lang}
                  label={t.origin}
                  value={originName}
                  customMode={customOrigin}
                  onToggleCustom={setCustomOrigin}
                  onChange={(name, type) => {
                    setOriginName(name);
                    setOriginType(type);
                  }}
                  airports={airports}
                  ports={ports}
                  hotels={hotels}
                  destinations={destinations}
                />

                {tripMode !== 'tour' && (
                  <SearchablePlaceSelect
                    lang={lang}
                    label={t.destination}
                    value={destinationName}
                    customMode={customDest}
                    onToggleCustom={setCustomDest}
                    onChange={(name, type) => {
                      setDestinationName(name);
                      setDestinationType(type);
                    }}
                    airports={airports}
                    ports={ports}
                    hotels={hotels}
                    destinations={destinations}
                  />
                )}
              </div>

              {/* Date, Time, Passengers, Luggage */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.date}</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      required
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full pl-9 pr-2 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.time}</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="time"
                      required
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full pl-9 pr-2 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.passengers}</label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min={1}
                      max={30}
                      required
                      value={passengers}
                      onChange={(e) => setPassengers(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full pl-9 pr-2 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.luggage}</label>
                  <div className="relative">
                    <Luggage className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={luggage}
                      onChange={(e) => setLuggage(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full pl-9 pr-2 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>

              {/* Client Details */}
              <div className="pt-4 border-t border-white/10 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.clientName}</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Carlos Mendoza"
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.clientCountry}</label>
                  <input
                    type="text"
                    value={clientCountry}
                    onChange={(e) => setClientCountry(e.target.value)}
                    placeholder={lang === 'en' ? 'United States / Panama' : 'Panamá / Estados Unidos'}
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.clientEmail}</label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="cliente@correo.com"
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.clientPhone}</label>
                  <input
                    type="tel"
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+507 6000-0000"
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.notes}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* Payment Method & Mode */}
              <div className="pt-4 border-t border-white/10 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-2">{t.paymentMethod}</label>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENT_METHODS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                          paymentMethod === pm
                            ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F3D16B]'
                            : 'bg-[#0A0A0B] border-white/15 text-[#B8C0CC] hover:border-white/30'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{pm}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C0CC] mb-2">{t.paymentMode}</label>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {(
                      [
                        ['arrival', t.payArrival],
                        ['deposit', `${t.payDeposit} (${settings.deposit_percent}%)`],
                        ['full', t.payFull],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPaymentMode(mode)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                          paymentMode === mode
                            ? 'bg-white/10 border-[#D4AF37] text-white'
                            : 'bg-[#0A0A0B] border-white/15 text-[#B8C0CC] hover:border-white/30'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 4 cols: Live Fare Summary Card */}
            <div className="lg:col-span-4 bg-[#121215] border border-[#D4AF37]/30 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
              <div>
                <div className="text-xs uppercase tracking-wider text-[#D4AF37] font-semibold">
                  {lang === 'en' ? 'Automatic Fare Summary' : 'Resumen de Cotización'}
                </div>
                <div className="mt-3 pb-4 border-b border-white/10">
                  {loadingQuote ? (
                    <div className="text-sm text-[#B8C0CC]">
                      {lang === 'en' ? 'Calculating...' : 'Calculando tarifa...'}
                    </div>
                  ) : quote && !quote.requiresQuote && quote.finalPrice !== null ? (
                    <div>
                      <div className="text-xs text-[#B8C0CC]">{t.estimatedTotal}</div>
                      <div className="font-mono text-4xl font-bold text-[#F3D16B] tabular-nums mt-1">
                        ${quote.finalPrice.toFixed(2)} <span className="text-sm font-normal text-white/60">USD</span>
                      </div>
                      {quote.discountAmount > 0 && (
                        <div className="text-xs text-emerald-400 mt-1 font-mono">
                          -{quote.discountAmount.toFixed(2)} USD ({quote.promoApplied})
                        </div>
                      )}
                      {paymentMode === 'deposit' && (
                        <div className="mt-3 pt-3 border-t border-white/10 text-xs space-y-1 font-mono tabular-nums">
                          <div className="flex justify-between text-[#B8C0CC]">
                            <span>{t.depositDue}:</span>
                            <span className="text-white font-semibold">${quote.depositAmount.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[#B8C0CC]">
                            <span>{t.balanceDue}:</span>
                            <span className="text-white">${quote.balanceDue.toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                      {(quote.notesEs || quote.notesEn) && (
                        <p className="text-xs text-[#B8C0CC] mt-3">
                          {lang === 'en' ? quote.notesEn : quote.notesEs}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="font-display text-2xl font-semibold text-[#F3D16B]">
                        {t.requestQuoteLabel}
                      </div>
                      <p className="text-xs text-[#B8C0CC] mt-2 leading-relaxed">{t.requestQuoteNote}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Promo Code Input */}
              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">{t.promoCode}</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="VIPPANAMA10"
                      className="w-full pl-8 pr-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppliedPromo(promoInput.trim())}
                    className="px-3 py-2 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap"
                  >
                    {t.applyPromo}
                  </button>
                </div>
              </div>

              {/* Route & Vehicle Snapshot */}
              <div className="text-xs space-y-2 bg-[#0A0A0B] p-3.5 rounded-lg border border-white/10">
                <div className="flex justify-between gap-2">
                  <span className="text-[#B8C0CC]">{lang === 'en' ? 'Vehicle' : 'Unidad'}:</span>
                  <span className="text-white font-medium text-right">GAC GS8 2026 4WD</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#B8C0CC]">{t.passengers}:</span>
                  <span className="text-white font-mono tabular-nums">{passengers}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#B8C0CC]">{t.luggage}:</span>
                  <span className="text-white font-mono tabular-nums">{luggage}</span>
                </div>
              </div>

              {submitError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-300">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 bg-[#D4AF37] text-[#0A0A0B] text-sm font-bold rounded-lg hover:bg-[#F3D16B] transition-colors disabled:opacity-60"
              >
                {submitting ? t.submitting : t.submitBooking}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
