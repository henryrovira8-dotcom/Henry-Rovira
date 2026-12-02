export type Lang = 'es' | 'en';

export type BookingStatus = 'pendiente' | 'confirmada' | 'en_proceso' | 'completada' | 'cancelada';

export type PaymentMethod = 'Visa' | 'Mastercard' | 'American Express' | 'Clave' | 'Efectivo';

export type PaymentMode = 'full' | 'deposit' | 'arrival';

export type PaymentStatus = 'pending' | 'pending_verification' | 'deposit_paid' | 'paid' | 'refunded';

export interface SiteSettings {
  business_name: string;
  brand_tagline_es: string;
  brand_tagline_en: string;
  location_es: string;
  location_en: string;
  whatsapp_number: string;
  whatsapp_url: string;
  email: string;
  ruc: string;
  domain: string;
  hero_title_es: string;
  hero_title_en: string;
  hero_subtitle_es: string;
  hero_subtitle_en: string;
  about_title_es: string;
  about_title_en: string;
  about_body_es: string;
  about_body_en: string;
  terms_es: string;
  terms_en: string;
  faq_es: string;
  faq_en: string;
  ga_measurement_id: string;
  gsc_verification: string;
  deposit_percent: number;
  payment_gateway_url: string;
  payment_gateway_name: string;
  social_instagram: string;
  social_facebook: string;
  social_tripadvisor: string;
}

export interface Vehicle {
  id: number;
  name: string;
  brand_model: string;
  year: number;
  drivetrain: string;
  interior_es: string;
  interior_en: string;
  features_es: string;
  features_en: string;
  max_passengers: number;
  max_luggage: number;
  image_url: string;
  is_primary: number;
  active: number;
  sort_order: number;
}

export interface Airport {
  id: number;
  code: string;
  name_es: string;
  name_en: string;
  city: string;
  province: string;
  description_es: string;
  description_en: string;
  active: number;
}

export interface Port {
  id: number;
  name_es: string;
  name_en: string;
  city: string;
  province: string;
  port_type: string;
  description_es: string;
  description_en: string;
  active: number;
}

export interface Hotel {
  id: number;
  name: string;
  province: string;
  city: string;
  zone: string;
  address: string;
  category: string;
  image_url: string;
  active: number;
}

export interface Destination {
  id: number;
  slug: string;
  name_es: string;
  name_en: string;
  region: string;
  province: string;
  description_es: string;
  description_en: string;
  highlights_es: string;
  highlights_en: string;
  image_url: string;
  featured: number;
  active: number;
}

export interface Tour {
  id: number;
  slug: string;
  title_es: string;
  title_en: string;
  summary_es: string;
  summary_en: string;
  itinerary_es: string;
  itinerary_en: string;
  duration_hours: number;
  base_price_1_2: number;
  extra_passenger_price: number;
  max_passengers: number;
  image_url: string;
  highlights_es: string;
  highlights_en: string;
  active: number;
  sort_order: number;
}

export interface Rate {
  id: number;
  origin_key: string;
  origin_label_es: string;
  origin_label_en: string;
  destination_key: string;
  destination_label_es: string;
  destination_label_en: string;
  service_type: string;
  price_1_2: number;
  price_3: number;
  price_4: number;
  price_5: number;
  price_6: number;
  roundtrip_discount_pct: number;
  hourly_rate: number;
  group_rate: number;
  supplement_fee: number;
  supplement_label_es: string;
  supplement_label_en: string;
  notes_es: string;
  notes_en: string;
  active: number;
}

export interface ServiceItem {
  id: number;
  service_key: string;
  title_es: string;
  title_en: string;
  description_es: string;
  description_en: string;
  active: number;
  sort_order: number;
}

export interface Promotion {
  id: number;
  code: string;
  title_es: string;
  title_en: string;
  description_es: string;
  description_en: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  valid_until: string;
  active: number;
}

export interface Booking {
  id: number;
  booking_code: string;
  service_type: string;
  trip_mode: 'one_way' | 'round_trip' | 'hourly' | 'tour';
  hours_requested: number;
  origin_type: string;
  origin_name: string;
  destination_type: string;
  destination_name: string;
  pickup_date: string;
  pickup_time: string;
  passengers: number;
  luggage: number;
  flight_number: string;
  client_name: string;
  client_country: string;
  client_email: string;
  client_phone: string;
  notes: string;
  vehicle_id: number | null;
  vehicle_name: string;
  promo_code: string;
  discount_amount: number;
  quoted_price: number | null;
  requires_quote: number;
  payment_method: PaymentMethod;
  payment_mode: PaymentMode;
  deposit_amount: number;
  balance_due: number;
  payment_status: PaymentStatus;
  status: BookingStatus;
  modification_request: string;
  cancellation_reason: string;
  email_sent: number;
  language: Lang;
  created_at: string;
  updated_at: string;
}

export interface Inquiry {
  id: number;
  name: string;
  email: string;
  phone: string;
  country: string;
  subject: string;
  message: string;
  status: 'nuevo' | 'respondido' | 'archivado';
  created_at: string;
}

export interface AdminUser {
  id: number;
  username: string;
  full_name: string;
  email: string;
  role: 'owner' | 'manager';
  active: number;
  created_at: string;
}

export interface QuoteCalculation {
  found: boolean;
  requiresQuote: boolean;
  basePrice: number | null;
  supplementFee: number;
  supplementLabelEs: string;
  supplementLabelEn: string;
  discountAmount: number;
  finalPrice: number | null;
  depositAmount: number;
  balanceDue: number;
  rateId: number | null;
  promoApplied: string | null;
  notesEs: string;
  notesEn: string;
}
