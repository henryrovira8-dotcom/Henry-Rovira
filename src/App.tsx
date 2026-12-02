import { useCallback, useEffect, useState } from 'react';
import {
  CarFront,
  Check,
  CreditCard,
  Globe,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Shield,
  X,
} from 'lucide-react';
import type {
  Airport,
  Destination,
  Hotel,
  Lang,
  Port,
  Promotion,
  Rate,
  ServiceItem,
  SiteSettings,
  Tour,
  Vehicle,
} from './shared/types';
import { UI_COPY } from './i18n/translations';
import { SafeImage } from './components/SafeImage';
import { QuoteAndBookingSection } from './components/QuoteAndBookingSection';
import { DirectoriesSection } from './components/DirectoriesSection';
import { PanamaCoverageMap } from './components/PanamaCoverageMap';
import { AdminDashboard } from './components/AdminDashboard';

interface BootstrapPayload {
  settings: SiteSettings;
  vehicles: Vehicle[];
  services: ServiceItem[];
  airports: Airport[];
  ports: Port[];
  hotels: Hotel[];
  destinations: Destination[];
  tours: Tour[];
  rates: Rate[];
  promotions: Promotion[];
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param === 'en' || param === 'es') return param;
    const saved = window.localStorage.getItem('hg_lang');
    return saved === 'en' ? 'en' : 'es';
  });

  const [view, setView] = useState<'public' | 'admin'>(() =>
    window.location.hash === '#admin' || window.location.pathname.endsWith('/admin') ? 'admin' : 'public'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#admin' || window.location.pathname.endsWith('/admin')) {
        setView('admin');
      } else if (window.location.hash === '') {
        setView('public');
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadError, setLoadError] = useState(false);

  // Prefill hooks from directories/map into Quote & Booking
  const [prefillOrigin, setPrefillOrigin] = useState<{ name: string; type: string } | null>(null);
  const [prefillDest, setPrefillDest] = useState<{ name: string; type: string } | null>(null);
  const [prefillTourSlug, setPrefillTourSlug] = useState<string | null>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactCountry, setContactCountry] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Bootstrap failed');
      const json = (await res.json()) as BootstrapPayload;
      setData(json);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Persist language & update SEO title/meta tags dynamically
  useEffect(() => {
    window.localStorage.setItem('hg_lang', lang);
    document.documentElement.lang = lang;
    const copy = UI_COPY[lang];
    document.title = copy.seoTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', copy.seoDescription);
  }, [lang]);

  // Optional GA4 & Search Console injection from Admin settings
  useEffect(() => {
    if (!data?.settings) return;
    if (data.settings.gsc_verification) {
      let tag = document.querySelector('meta[name="google-site-verification"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', 'google-site-verification');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', data.settings.gsc_verification);
    }
    if (data.settings.ga_measurement_id && !document.getElementById('hg-ga4-script')) {
      const s = document.createElement('script');
      s.id = 'hg-ga4-script';
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(data.settings.ga_measurement_id)}`;
      document.head.appendChild(s);
    }
  }, [data?.settings]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePickOrigin = (name: string, type: string) => {
    setPrefillTourSlug(null);
    setPrefillOrigin({ name, type });
    scrollToSection('reservar');
  };

  const handlePickDestination = (name: string, type: string) => {
    setPrefillTourSlug(null);
    setPrefillDest({ name, type });
    scrollToSection('reservar');
  };

  const handleBookTour = (slug: string) => {
    setPrefillTourSlug(slug);
    scrollToSection('reservar');
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactSending(true);
    setContactSent(false);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          country: contactCountry,
          subject: contactSubject,
          message: contactMessage,
        }),
      });
      if (res.ok) {
        setContactSent(true);
        setContactName('');
        setContactEmail('');
        setContactPhone('');
        setContactCountry('');
        setContactSubject('');
        setContactMessage('');
      }
    } finally {
      setContactSending(false);
    }
  };

  if (view === 'admin') {
    return (
      <AdminDashboard
        lang={lang}
        onExit={() => {
          window.location.hash = '';
          setView('public');
        }}
        onDataMutated={loadBootstrap}
      />
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-display text-3xl text-[#D4AF37] mb-2">H.G. Travel &amp; Tours Panamá</h1>
        <p className="text-sm text-[#B8C0CC] mb-4">
          {lang === 'en' ? 'Unable to load service directory.' : 'No se pudo cargar el catálogo de servicios.'}
        </p>
        <button
          type="button"
          onClick={loadBootstrap}
          className="px-5 py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg"
        >
          {lang === 'en' ? 'Retry' : 'Reintentar'}
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="font-display text-2xl text-[#D4AF37] tracking-wide">H.G. Travel &amp; Tours Panamá</div>
          <div className="text-xs text-[#B8C0CC]">
            {lang === 'en' ? 'Loading VIP Platform...' : 'Cargando plataforma VIP...'}
          </div>
        </div>
      </div>
    );
  }

  const copy = UI_COPY[lang];
  const { settings, vehicles, services, airports, ports, hotels, destinations, tours, rates, promotions } = data;
  const heroVehicle = vehicles[0];
  const interiorVehicle = vehicles[1] || vehicles[0];

  const faqItems = (lang === 'en' ? settings.faq_en : settings.faq_es)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div id="inicio" className="min-h-screen bg-[#0A0A0B] text-white flex flex-col">
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-[#0A0A0B]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('inicio');
            }}
            className="font-display text-lg sm:text-xl font-semibold tracking-wide text-[#F3D16B] whitespace-nowrap shrink-0"
          >
            H.G. Travel &amp; Tours
          </a>

          {/* Zone 2: Single-line Navigation Links */}
          <nav className="hidden xl:flex items-center gap-5 text-xs font-medium text-[#B8C0CC]">
            {[
              ['inicio', copy.nav.home],
              ['traslados', copy.nav.transfers],
              ['aeropuertos', copy.nav.airports],
              ['hoteles', copy.nav.hotels],
              ['destinos', copy.nav.destinations],
              ['tours', copy.nav.tours],
              ['tarifas', copy.nav.rates],
              ['nosotros', copy.nav.about],
              ['contacto', copy.nav.contact],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(id);
                }}
                className="hover:text-[#F3D16B] transition-colors whitespace-nowrap shrink-0"
              >
                {label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Language Switcher + Primary CTA + Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center bg-[#121215] border border-white/15 rounded-lg p-0.5 text-[11px] font-semibold"
              role="group"
              aria-label="Language selector"
            >
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
                  lang === 'es' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#B8C0CC] hover:text-white'
                }`}
              >
                ESPAÑOL
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
                  lang === 'en' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#B8C0CC] hover:text-white'
                }`}
              >
                ENGLISH
              </button>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('reservar')}
              className="hidden sm:inline-flex px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.book}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                window.location.hash = 'admin';
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 border border-white/15 bg-[#121215] text-xs font-medium text-[#B8C0CC] hover:text-white hover:border-[#D4AF37] rounded-lg transition-colors whitespace-nowrap shrink-0"
              title={copy.nav.admin}
            >
              <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="xl:hidden p-2 border border-white/15 rounded-lg text-white hover:border-[#D4AF37]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#121215] border-t border-white/10 px-4 py-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              ['inicio', copy.nav.home],
              ['traslados', copy.nav.transfers],
              ['aeropuertos', copy.nav.airports],
              ['hoteles', copy.nav.hotels],
              ['destinos', copy.nav.destinations],
              ['tours', copy.nav.tours],
              ['tarifas', copy.nav.rates],
              ['reservar', copy.nav.book],
              ['nosotros', copy.nav.about],
              ['contacto', copy.nav.contact],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(id);
                }}
                className="px-3 py-2 text-xs font-medium text-white bg-[#0A0A0B] border border-white/10 rounded-lg hover:border-[#D4AF37]"
              >
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                window.location.hash = 'admin';
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-3 py-2 text-xs font-semibold text-[#F3D16B] bg-[#0A0A0B] border border-[#D4AF37]/40 rounded-lg inline-flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{copy.nav.admin}</span>
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative bg-[#0A0A0B] overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-3">
                {copy.hero.badge}
              </div>
              <h1
                className="font-display font-semibold text-white leading-[1.08] tracking-tight"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)', textWrap: 'balance' }}
              >
                {lang === 'en' ? settings.hero_title_en : settings.hero_title_es}
              </h1>
              <p className="text-base sm:text-lg text-[#F3D16B] font-medium mt-3">
                {lang === 'en' ? settings.brand_tagline_en : settings.brand_tagline_es}
              </p>
              <p className="text-sm sm:text-base text-[#B8C0CC] mt-3 max-w-xl leading-relaxed">
                {lang === 'en' ? settings.hero_subtitle_en : settings.hero_subtitle_es}
              </p>

              {/* 3 Required Hero Action Buttons */}
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('reservar')}
                  className="px-6 py-3 bg-[#D4AF37] text-[#0A0A0B] text-sm font-bold rounded-lg hover:bg-[#F3D16B] transition-colors whitespace-nowrap"
                >
                  {copy.hero.ctaBook}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('traslados')}
                  className="px-6 py-3 bg-white/5 border border-white/20 text-white text-sm font-semibold rounded-lg hover:border-[#D4AF37] transition-colors whitespace-nowrap"
                >
                  {copy.hero.ctaQuote}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('contacto')}
                  className="px-6 py-3 border border-[#D4AF37]/40 text-[#F3D16B] text-sm font-semibold rounded-lg hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap"
                >
                  {copy.hero.ctaFind}
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 text-xs text-[#B8C0CC]">
                {copy.hero.trustLine}
              </div>
            </div>

            {/* Hero 16:9 Flagship SUV Visual */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="relative rounded-xl overflow-hidden border border-[#D4AF37]/30 bg-[#121215] h-full min-h-[300px]">
                <SafeImage
                  src={heroVehicle?.image_url}
                  alt={heroVehicle?.name || 'GAC GS8 New Speed Silver 2026 4WD'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-5">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#D4AF37]">
                    {copy.hero.fleetTag}
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    {copy.hero.fleetSpec}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Key Metrics Strip below Hero */}
          <div className="border-y border-white/10 bg-[#121215]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left">
              <div>
                <div className="font-mono text-2xl font-bold text-[#F3D16B] tabular-nums">{airports.length}</div>
                <div className="text-xs text-[#B8C0CC]">
                  {lang === 'en' ? 'National & International Airports' : 'Aeropuertos Cubiertos'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#F3D16B] tabular-nums">{hotels.length}+</div>
                <div className="text-xs text-[#B8C0CC]">
                  {lang === 'en' ? 'Verified Panama Hotels' : 'Hoteles Reales en Panamá'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#F3D16B] tabular-nums">{destinations.length}</div>
                <div className="text-xs text-[#B8C0CC]">
                  {lang === 'en' ? 'Curated Destinations' : 'Destinos Turísticos'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#F3D16B] tabular-nums">100% VIP</div>
                <div className="text-xs text-[#B8C0CC]">
                  {lang === 'en' ? 'Private Door-to-Door Fleet' : 'Servicio Privado Puerta a Puerta'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SERVICES & ADVANTAGES + FLEET */}
        <section className="py-20 bg-[#0D0D10]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="mb-10">
              <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
                {lang === 'en' ? 'Core Services' : 'Portafolio VIP'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {copy.sections.servicesTitle}
              </h2>
              <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{copy.sections.servicesSubtitle}</p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
              {services.map((srv, idx) => (
                <div
                  key={srv.id}
                  className="bg-[#121215] border border-white/10 rounded-xl p-5 hover:border-[#D4AF37]/40 transition-colors"
                >
                  <div className="font-mono text-xs text-[#D4AF37] mb-2 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    {lang === 'en' ? srv.title_en : srv.title_es}
                  </h3>
                  <p className="text-xs text-[#B8C0CC] mt-2 leading-relaxed">
                    {lang === 'en' ? srv.description_en : srv.description_es}
                  </p>
                </div>
              ))}
            </div>

            {/* Fleet & 9 Advantages Split */}
            <div className="grid lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 bg-[#121215] border border-white/10 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <SafeImage
                    src={interiorVehicle?.image_url}
                    alt={interiorVehicle?.name || 'GAC GS8 Interior'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#D4AF37] font-semibold">
                      {copy.sections.fleetTitle}
                    </div>
                    <h3 className="font-display text-2xl text-white mt-1">
                      {heroVehicle?.name || 'GAC GS8 New Speed Silver 2026 4WD'}
                    </h3>
                    <p className="text-xs text-[#B8C0CC] mt-2 leading-relaxed">
                      {lang === 'en' ? heroVehicle?.interior_en : heroVehicle?.interior_es}
                      {' · '}
                      {lang === 'en' ? heroVehicle?.features_en : heroVehicle?.features_es}
                    </p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-4 text-xs font-mono text-[#F3D16B] tabular-nums">
                    <span>{heroVehicle?.year || 2026} · {heroVehicle?.drivetrain || '4WD'}</span>
                    <span>
                      {lang === 'en' ? 'Capacity' : 'Capacidad'}: {heroVehicle?.max_passengers || 6} pax ·{' '}
                      {heroVehicle?.max_luggage || 6} {lang === 'en' ? 'bags' : 'maletas'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 bg-[#121215] border border-white/10 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#D4AF37] font-semibold">
                    {copy.sections.advantagesTitle}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl text-white mt-1">
                    {copy.sections.advantagesSubtitle}
                  </h3>
                  <div className="mt-6 grid sm:grid-cols-2 gap-3">
                    {copy.advantages.map((adv) => (
                      <div key={adv} className="flex items-center gap-2.5 text-sm text-white">
                        <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        <span>{adv}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-xs text-[#B8C0CC]">
                    {lang === 'en'
                      ? 'Additional multi-passenger vans available for large groups.'
                      : 'Unidades adicionales disponibles para grupos y eventos corporativos.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection('reservar')}
                    className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B] whitespace-nowrap"
                  >
                    {copy.hero.ctaBook}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* QUOTE & BOOKING ENGINE */}
        <QuoteAndBookingSection
          lang={lang}
          settings={settings}
          airports={airports}
          ports={ports}
          hotels={hotels}
          destinations={destinations}
          tours={tours}
          prefillOrigin={prefillOrigin}
          prefillDestination={prefillDest}
          prefillTourSlug={prefillTourSlug}
        />

        {/* AIRPORTS, PORTS, 151+ HOTELS, DESTINATIONS, TOURS, RATES */}
        <DirectoriesSection
          lang={lang}
          airports={airports}
          ports={ports}
          hotels={hotels}
          destinations={destinations}
          tours={tours}
          rates={rates}
          promotions={promotions}
          onPickOrigin={handlePickOrigin}
          onPickDestination={handlePickDestination}
          onBookTour={handleBookTour}
        />

        {/* ABOUT US, PAYMENT METHODS, FAQ & TERMS */}
        <section id="nosotros" className="py-20 border-t border-white/10 bg-[#0A0A0B]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
                  {copy.sections.aboutTitle}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  {lang === 'en' ? settings.about_title_en : settings.about_title_es}
                </h2>
                <p className="text-sm sm:text-base text-[#B8C0CC] leading-relaxed">
                  {lang === 'en' ? settings.about_body_en : settings.about_body_es}
                </p>

                {/* Payment Methods Block */}
                <div className="pt-6 border-t border-white/10">
                  <h3 className="text-sm font-semibold text-white mb-1">{copy.sections.paymentTitle}</h3>
                  <p className="text-xs text-[#B8C0CC] mb-3">{copy.sections.paymentSubtitle}</p>
                  <div className="flex flex-wrap gap-2">
                    {['Visa', 'Mastercard', 'American Express', 'Clave', lang === 'en' ? 'Cash (USD)' : 'Efectivo (USD)'].map(
                      (m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#121215] border border-white/15 rounded-md text-xs font-medium text-white"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>{m}</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* FAQ & Terms */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-[#121215] border border-white/10 rounded-xl p-6">
                  <h3 className="font-display text-2xl text-white mb-3">{copy.sections.faqTitle}</h3>
                  <div className="space-y-3 text-xs text-[#B8C0CC] leading-relaxed">
                    {faqItems.map((item, idx) => (
                      <p key={idx} className="pb-2.5 border-b border-white/5 last:border-b-0 last:pb-0">
                        {item}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="bg-[#121215] border border-white/10 rounded-xl p-6">
                  <h3 className="font-display text-2xl text-white mb-2 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[#D4AF37]" />
                    <span>{copy.sections.termsTitle}</span>
                  </h3>
                  <p className="text-xs text-[#B8C0CC] leading-relaxed">
                    {lang === 'en' ? settings.terms_en : settings.terms_es}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT & PANAMA COVERAGE MAP */}
        <section id="contacto" className="py-20 border-t border-white/10 bg-[#0D0D10]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="mb-10">
              <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
                {lang === 'en' ? 'Direct Executive Contact' : 'Contacto Directo'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {copy.sections.contactTitle}
              </h2>
              <p className="text-sm text-[#B8C0CC] mt-2">{copy.sections.contactSubtitle}</p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Left: Map + Direct Contact Cards */}
              <div className="lg:col-span-7 space-y-6">
                <PanamaCoverageMap
                  lang={lang}
                  onSelectPlace={(place) => handlePickDestination(place, 'destination')}
                />

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#121215] border border-white/10 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-[#D4AF37] font-semibold">
                      <Phone className="w-4 h-4" />
                      <span>WhatsApp VIP</span>
                    </div>
                    <div className="font-mono text-sm text-white">{settings.whatsapp_number}</div>
                    <a
                      href={settings.whatsapp_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#25D366] hover:underline font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{copy.contact.directWhatsapp}</span>
                    </a>
                  </div>

                  <div className="bg-[#121215] border border-white/10 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-[#D4AF37] font-semibold">
                      <Mail className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Email & Tax ID' : 'Correo y RUC'}</span>
                    </div>
                    <div className="text-sm text-white">{settings.email}</div>
                    <div className="text-[#B8C0CC] font-mono">
                      RUC: {settings.ruc} · {settings.domain}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Contact Form */}
              <form
                onSubmit={handleContactSubmit}
                className="lg:col-span-5 bg-[#121215] border border-white/10 rounded-xl p-6 space-y-4"
              >
                <h3 className="font-display text-2xl text-white">
                  {lang === 'en' ? 'Send Us a Message' : 'Formulario de Contacto'}
                </h3>

                {contactSent && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-300">
                    {copy.contact.sentOk}
                  </div>
                )}

                <div>
                  <label className="block text-xs text-[#B8C0CC] mb-1">{copy.contact.name}</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#B8C0CC] mb-1">{copy.contact.email}</label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8C0CC] mb-1">{copy.contact.phone}</label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#B8C0CC] mb-1">{copy.contact.country}</label>
                    <input
                      type="text"
                      value={contactCountry}
                      onChange={(e) => setContactCountry(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8C0CC] mb-1">{copy.contact.subject}</label>
                    <input
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#B8C0CC] mb-1">{copy.contact.message}</label>
                  <textarea
                    rows={4}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={contactSending}
                  className="w-full py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-sm font-bold rounded-lg hover:bg-[#F3D16B] transition-colors"
                >
                  {copy.contact.sendBtn}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET LUXURY FOOTER */}
      <footer className="bg-[#08080A] border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#B8C0CC]">
          <div className="space-y-1">
            <div className="font-display text-lg font-semibold text-[#F3D16B]">
              {settings.business_name}
            </div>
            <div>
              {lang === 'en' ? settings.location_en : settings.location_es} · RUC {settings.ruc} · {settings.domain}
            </div>
            <div>
              © {new Date().getFullYear()} {settings.business_name}. {copy.footer.rights}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href={settings.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F3D16B] inline-flex items-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>{settings.whatsapp_number}</span>
            </a>
            <a href={`mailto:${settings.email}`} className="hover:text-[#F3D16B] inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{settings.email}</span>
            </a>
            <button
              type="button"
              onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
              className="hover:text-[#F3D16B] inline-flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{lang === 'es' ? 'English' : 'Español'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.hash = 'admin';
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 rounded-lg text-white hover:border-[#D4AF37] transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{copy.footer.ownerPanel}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* PERMANENT FLOATING WHATSAPP BUTTON */}
      <a
        href={`${settings.whatsapp_url}?text=${encodeURIComponent(
          lang === 'en'
            ? 'Hello H.G. Travel & Tours Panama, I would like information about VIP private transportation.'
            : 'Hola H.G. Travel & Tours Panamá, deseo información sobre transporte privado VIP.'
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={copy.footer.whatsappFloat}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 bg-[#25D366] text-[#0A0A0B] font-bold text-xs rounded-full shadow-2xl hover:brightness-110 transition"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">{copy.footer.whatsappFloat}</span>
      </a>
    </div>
  );
}
