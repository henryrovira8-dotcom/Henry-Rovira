import { useMemo, useState } from 'react';
import {
  Anchor,
  Building2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  MapPin,
  Plane,
  Search,
  Tag,
} from 'lucide-react';
import type {
  Airport,
  Destination,
  Hotel,
  Lang,
  Port,
  Promotion,
  Rate,
  Tour,
} from '../shared/types';
import { UI_COPY } from '../i18n/translations';
import { SafeImage } from './SafeImage';

interface DirectoriesSectionProps {
  lang: Lang;
  airports: Airport[];
  ports: Port[];
  hotels: Hotel[];
  destinations: Destination[];
  tours: Tour[];
  rates: Rate[];
  promotions: Promotion[];
  onPickOrigin: (name: string, type: string) => void;
  onPickDestination: (name: string, type: string) => void;
  onBookTour: (tourSlug: string) => void;
}

export function DirectoriesSection({
  lang,
  airports,
  ports,
  hotels,
  destinations,
  tours,
  rates,
  promotions,
  onPickOrigin,
  onPickDestination,
  onBookTour,
}: DirectoriesSectionProps) {
  const s = UI_COPY[lang].sections;
  const d = UI_COPY[lang].directories;
  const rCopy = UI_COPY[lang].rates;

  // Hotels filter state
  const [hotelSearch, setHotelSearch] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('ALL');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [hotelLimit, setHotelLimit] = useState(24);

  // Destinations filter state
  const [regionFilter, setRegionFilter] = useState('ALL');

  // Expanded tour itinerary state
  const [expandedTourId, setExpandedTourId] = useState<number | null>(tours[0]?.id || null);

  const provinces = useMemo(
    () => Array.from(new Set(hotels.map((h) => h.province))).sort(),
    [hotels]
  );

  const cities = useMemo(() => {
    const base = provinceFilter === 'ALL' ? hotels : hotels.filter((h) => h.province === provinceFilter);
    return Array.from(new Set(base.map((h) => h.city))).sort();
  }, [hotels, provinceFilter]);

  const filteredHotels = useMemo(() => {
    const q = hotelSearch.trim().toLowerCase();
    return hotels.filter((h) => {
      if (provinceFilter !== 'ALL' && h.province !== provinceFilter) return false;
      if (cityFilter !== 'ALL' && h.city !== cityFilter) return false;
      if (q) {
        return (
          h.name.toLowerCase().includes(q) ||
          h.zone.toLowerCase().includes(q) ||
          h.city.toLowerCase().includes(q) ||
          h.province.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [hotels, hotelSearch, provinceFilter, cityFilter]);

  const regions = useMemo(
    () => Array.from(new Set(destinations.map((dest) => dest.region))),
    [destinations]
  );

  const filteredDestinations = useMemo(() => {
    if (regionFilter === 'ALL') return destinations;
    return destinations.filter((dest) => dest.region === regionFilter);
  }, [destinations, regionFilter]);

  return (
    <>
      {/* 6 & 7: AIRPORTS & PORTS */}
      <section id="aeropuertos" className="py-20 border-t border-white/10 bg-[#0D0D10]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-10">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
              {lang === 'en' ? 'Air & Sea Connectivity' : 'Conectividad Aérea y Marítima'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {s.airportsTitle}
            </h2>
            <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{s.airportsSubtitle}</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {airports.map((a) => {
              const label = lang === 'en' ? `${a.name_en} (${a.code})` : `${a.name_es} (${a.code})`;
              return (
                <div
                  key={a.id}
                  className="bg-[#121215] border border-white/10 rounded-xl p-5 flex flex-col justify-between hover:border-[#D4AF37]/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#D4AF37] font-mono mb-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Plane className="w-3.5 h-3.5" />
                        <span>{a.code}</span>
                      </span>
                      <span className="text-[#B8C0CC]">{a.city} · {a.province}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">
                      {lang === 'en' ? a.name_en : a.name_es}
                    </h3>
                    <p className="text-xs text-[#B8C0CC] mt-2 leading-relaxed">
                      {lang === 'en' ? a.description_en : a.description_es}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onPickOrigin(label, 'airport')}
                      className="flex-1 py-1.5 px-2.5 text-xs font-semibold bg-[#D4AF37] text-[#0A0A0B] rounded-md hover:bg-[#F3D16B] transition-colors whitespace-nowrap"
                    >
                      {d.quoteFromHere}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPickDestination(label, 'airport')}
                      className="flex-1 py-1.5 px-2.5 text-xs font-medium border border-white/20 text-white rounded-md hover:border-[#D4AF37] transition-colors whitespace-nowrap"
                    >
                      {d.quoteToHere}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ports & Cruise Terminals */}
          <div className="mt-14">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white mb-2">
              {s.portsTitle}
            </h3>
            <p className="text-sm text-[#B8C0CC] mb-6">{s.portsSubtitle}</p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ports.map((p) => {
                const label = lang === 'en' ? p.name_en : p.name_es;
                return (
                  <div
                    key={p.id}
                    className="bg-[#121215] border border-white/10 rounded-xl p-5 flex flex-col justify-between hover:border-[#D4AF37]/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#B8C0CC] mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[#F3D16B] font-medium">
                          <Anchor className="w-3.5 h-3.5" />
                          <span>{p.port_type}</span>
                        </span>
                        <span>{p.city} · {p.province}</span>
                      </div>
                      <h4 className="text-base font-semibold text-white">{label}</h4>
                      <p className="text-xs text-[#B8C0CC] mt-2 leading-relaxed">
                        {lang === 'en' ? p.description_en : p.description_es}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/10 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onPickOrigin(label, 'port')}
                        className="flex-1 py-1.5 px-2.5 text-xs font-semibold bg-[#D4AF37] text-[#0A0A0B] rounded-md hover:bg-[#F3D16B] transition-colors whitespace-nowrap"
                      >
                        {d.quoteFromHere}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPickDestination(label, 'port')}
                        className="flex-1 py-1.5 px-2.5 text-xs font-medium border border-white/20 text-white rounded-md hover:border-[#D4AF37] transition-colors whitespace-nowrap"
                      >
                        {d.quoteToHere}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8: COMPLETE HOTEL DIRECTORY (151+ REAL HOTELS) */}
      <section id="hoteles" className="py-20 border-t border-white/10 bg-[#0A0A0B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
                <span className="font-mono tabular-nums">{hotels.length}</span> {d.showingHotels}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {s.hotelsTitle}
              </h2>
              <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{s.hotelsSubtitle}</p>
            </div>
          </div>

          {/* Search & Province / City Filters */}
          <div className="bg-[#121215] border border-white/10 rounded-xl p-4 mb-6 grid sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={hotelSearch}
                onChange={(e) => {
                  setHotelSearch(e.target.value);
                  setHotelLimit(24);
                }}
                placeholder={d.searchHotels}
                className="w-full pl-10 pr-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={provinceFilter}
                onChange={(e) => {
                  setProvinceFilter(e.target.value);
                  setCityFilter('ALL');
                  setHotelLimit(24);
                }}
                className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="ALL">{d.allProvinces}</option>
                {provinces.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  setHotelLimit(24);
                }}
                className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="ALL">{d.allCities}</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-xs text-[#B8C0CC] mb-4 font-mono tabular-nums">
            {lang === 'en'
              ? `Showing ${Math.min(hotelLimit, filteredHotels.length)} of ${filteredHotels.length} hotels`
              : `Mostrando ${Math.min(hotelLimit, filteredHotels.length)} de ${filteredHotels.length} hoteles`}
          </div>

          {filteredHotels.length === 0 ? (
            <div className="p-8 text-center bg-[#121215] border border-white/10 rounded-xl text-sm text-[#B8C0CC]">
              {d.noResults}
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredHotels.slice(0, hotelLimit).map((h) => (
                  <div
                    key={h.id}
                    className="bg-[#121215] border border-white/10 rounded-xl p-4 flex flex-col justify-between hover:border-[#D4AF37]/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#B8C0CC] mb-1.5">
                        <span className="truncate text-[#D4AF37] font-medium">
                          {h.province} · {h.city}
                        </span>
                        {h.category && <span className="shrink-0 text-white/60">{h.category}</span>}
                      </div>
                      <h3 className="text-sm font-semibold text-white flex items-start gap-2">
                        <Building2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                        <span>{h.name}</span>
                      </h3>
                      {(h.zone || h.address) && (
                        <p className="text-xs text-[#B8C0CC] mt-1.5">
                          {h.zone}
                          {h.zone && h.address ? ' — ' : ''}
                          {h.address}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onPickOrigin(h.name, 'hotel')}
                        className="flex-1 py-1.5 px-2 text-xs font-medium bg-white/5 hover:bg-[#D4AF37] text-white hover:text-[#0A0A0B] border border-white/15 rounded-md transition-colors whitespace-nowrap"
                      >
                        {d.setAsOrigin}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPickDestination(h.name, 'hotel')}
                        className="flex-1 py-1.5 px-2 text-xs font-semibold bg-[#D4AF37]/15 hover:bg-[#D4AF37] text-[#F3D16B] hover:text-[#0A0A0B] border border-[#D4AF37]/40 rounded-md transition-colors whitespace-nowrap"
                      >
                        {d.setAsDestination}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {filteredHotels.length > 24 && (
                <div className="mt-8 flex justify-center gap-3">
                  {hotelLimit < filteredHotels.length && (
                    <button
                      type="button"
                      onClick={() => setHotelLimit((n) => n + 48)}
                      className="px-6 py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-xs font-semibold rounded-lg hover:bg-[#F3D16B] transition-colors"
                    >
                      {d.showMore} ({filteredHotels.length - hotelLimit})
                    </button>
                  )}
                  {hotelLimit > 24 && (
                    <button
                      type="button"
                      onClick={() => setHotelLimit(24)}
                      className="px-6 py-2.5 border border-white/20 text-white text-xs font-medium rounded-lg hover:border-[#D4AF37] transition-colors"
                    >
                      {d.showLess}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 9: TOURIST DESTINATIONS DIRECTORY */}
      <section id="destinos" className="py-20 border-t border-white/10 bg-[#0D0D10]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
              {lang === 'en' ? 'Nationwide Destinations' : 'Destinos de Panamá'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {s.destinationsTitle}
            </h2>
            <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{s.destinationsSubtitle}</p>
          </div>

          {/* Region Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 mb-8">
            <button
              type="button"
              onClick={() => setRegionFilter('ALL')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                regionFilter === 'ALL'
                  ? 'bg-[#D4AF37] text-[#0A0A0B] border-[#D4AF37]'
                  : 'bg-[#121215] text-[#B8C0CC] border-white/10 hover:text-white'
              }`}
            >
              {d.allRegions}
            </button>
            {regions.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  regionFilter === reg
                    ? 'bg-[#D4AF37] text-[#0A0A0B] border-[#D4AF37]'
                    : 'bg-[#121215] text-[#B8C0CC] border-white/10 hover:text-white'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDestinations.map((dest) => {
              const title = lang === 'en' ? dest.name_en : dest.name_es;
              const desc = lang === 'en' ? dest.description_en : dest.description_es;
              const highlights = lang === 'en' ? dest.highlights_en : dest.highlights_es;
              return (
                <article
                  key={dest.id}
                  className="bg-[#121215] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#D4AF37]/40 transition-colors"
                >
                  <div>
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A0A0B]">
                      <SafeImage
                        src={dest.image_url}
                        alt={title}
                        fallbackLabel={title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-xs text-[#D4AF37] font-medium mb-1">
                        {dest.region} · {dest.province}
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-white">{title}</h3>
                      <p className="text-xs text-[#B8C0CC] mt-2 leading-relaxed">{desc}</p>
                      {highlights && (
                        <p className="text-[11px] text-white/75 mt-3 pt-3 border-t border-white/10">
                          {highlights}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => onPickDestination(title, 'destination')}
                      className="w-full py-2 px-4 bg-white/5 hover:bg-[#D4AF37] text-white hover:text-[#0A0A0B] border border-white/15 hover:border-[#D4AF37] text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{d.quoteTransfer}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10: PRIVATE TOURS */}
      <section id="tours" className="py-20 border-t border-white/10 bg-[#0A0A0B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-10">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
              {lang === 'en' ? 'Bespoke Experiences' : 'Experiencias Privadas'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {s.toursTitle}
            </h2>
            <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{s.toursSubtitle}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {tours.map((tour) => {
              const title = lang === 'en' ? tour.title_en : tour.title_es;
              const summary = lang === 'en' ? tour.summary_en : tour.summary_es;
              const itinerary = lang === 'en' ? tour.itinerary_en : tour.itinerary_es;
              const highlights = lang === 'en' ? tour.highlights_en : tour.highlights_es;
              const isOpen = expandedTourId === tour.id;

              return (
                <div
                  key={tour.id}
                  className="bg-[#121215] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A0A0B] relative">
                      <SafeImage
                        src={tour.image_url}
                        alt={title}
                        fallbackLabel={title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B8C0CC] mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[#D4AF37] font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {tour.duration_hours} {d.hoursUnit} · {lang === 'en' ? 'Private VIP' : 'Servicio privado'}
                          </span>
                        </span>
                        <span className="font-mono text-[#F3D16B] font-semibold tabular-nums">
                          ${tour.base_price_1_2} ({d.fromPrice})
                        </span>
                      </div>

                      <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                        {title}
                      </h3>
                      <p className="text-sm text-[#B8C0CC] mt-2 leading-relaxed">{summary}</p>
                      <p className="text-xs text-white/80 mt-3">{highlights}</p>
                      <p className="text-xs text-[#D4AF37] mt-1 font-mono tabular-nums">
                        +${tour.extra_passenger_price} USD {d.extraPax}
                      </p>

                      {isOpen && (
                        <div className="mt-4 p-4 bg-[#0A0A0B] border border-white/10 rounded-lg text-xs text-[#B8C0CC] whitespace-pre-line leading-relaxed">
                          {itinerary}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onBookTour(tour.slug)}
                      className="flex-1 py-2.5 px-4 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Compass className="w-4 h-4" />
                      <span>{d.bookTour}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedTourId(isOpen ? null : tour.id)}
                      className="py-2.5 px-4 border border-white/15 text-white text-xs font-medium rounded-lg hover:border-[#D4AF37] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span>{isOpen ? d.hideItinerary : d.viewItinerary}</span>
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11: OFFICIAL RATES */}
      <section id="tarifas" className="py-20 border-t border-white/10 bg-[#0D0D10]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
              {lang === 'en' ? 'Transparent Pricing' : 'Tarifas Transparentes'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {s.ratesTitle}
            </h2>
            <p className="text-sm text-[#B8C0CC] mt-2 max-w-2xl">{s.ratesSubtitle}</p>
          </div>

          {/* Primary Matrix Table */}
          <div className="bg-[#121215] border border-white/10 rounded-xl overflow-hidden mb-8">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0A0A0B] border-b border-white/10 text-xs text-[#D4AF37] uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">{rCopy.routeCol}</th>
                    <th className="py-3.5 px-3 font-semibold text-right">{rCopy.pax1_2}</th>
                    <th className="py-3.5 px-3 font-semibold text-right">{rCopy.pax3}</th>
                    <th className="py-3.5 px-3 font-semibold text-right">{rCopy.pax4}</th>
                    <th className="py-3.5 px-3 font-semibold text-right">{rCopy.pax5}</th>
                    <th className="py-3.5 px-3 font-semibold text-right">{rCopy.pax6}</th>
                    <th className="py-3.5 px-3 font-semibold text-right">{rCopy.roundtripCol}</th>
                    <th className="py-3.5 px-4 font-semibold text-right">{rCopy.actionCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {rates.map((r) => {
                    const origin = lang === 'en' ? r.origin_label_en : r.origin_label_es;
                    const dest = lang === 'en' ? r.destination_label_en : r.destination_label_es;
                    return (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-white">
                            {origin} <span className="text-[#D4AF37]">→</span> {dest}
                          </div>
                          {(r.notes_es || r.notes_en) && (
                            <div className="text-xs text-[#B8C0CC] mt-0.5">
                              {lang === 'en' ? r.notes_en : r.notes_es}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-[#F3D16B]">
                          ${r.price_1_2}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-white">${r.price_3}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-white">${r.price_4}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-white">${r.price_5}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-white">${r.price_6}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#B8C0CC]">
                          {r.roundtrip_discount_pct > 0 ? `${r.roundtrip_discount_pct}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onPickOrigin(origin, 'rate');
                              onPickDestination(dest, 'rate');
                            }}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#D4AF37]/15 text-[#F3D16B] border border-[#D4AF37]/40 rounded-md hover:bg-[#D4AF37] hover:text-[#0A0A0B] transition-colors whitespace-nowrap"
                          >
                            {d.bookTour === 'Book Tour' ? 'Quote' : 'Cotizar'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-[#B8C0CC] mb-8">{rCopy.customRouteNote}</p>

          {/* Active Promotions */}
          {promotions.length > 0 && (
            <div>
              <h3 className="font-display text-2xl text-white mb-4">{rCopy.promosTitle}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {promotions.map((pr) => (
                  <div
                    key={pr.id}
                    className="bg-[#121215] border border-[#D4AF37]/30 rounded-xl p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#F3D16B]">
                        <Tag className="w-3.5 h-3.5" />
                        <span>{pr.code}</span>
                      </div>
                      <h4 className="text-base font-semibold text-white mt-1">
                        {lang === 'en' ? pr.title_en : pr.title_es}
                      </h4>
                      <p className="text-xs text-[#B8C0CC] mt-1">
                        {lang === 'en' ? pr.description_en : pr.description_es}
                      </p>
                    </div>
                    <div className="font-mono text-xl font-bold text-[#D4AF37] tabular-nums shrink-0">
                      {pr.discount_type === 'percent' ? `-${pr.discount_value}%` : `-$${pr.discount_value}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
