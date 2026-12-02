import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, PenLine, Search } from 'lucide-react';
import type { Airport, Destination, Hotel, Lang, Port } from '../shared/types';
import { UI_COPY } from '../i18n/translations';

export interface PlaceOption {
  type: 'airport' | 'port' | 'hotel' | 'destination';
  label: string;
  subtitle: string;
}

interface SearchablePlaceSelectProps {
  lang: Lang;
  label: string;
  value: string;
  customMode: boolean;
  onToggleCustom: (custom: boolean) => void;
  onChange: (value: string, type: string) => void;
  airports: Airport[];
  ports: Port[];
  hotels: Hotel[];
  destinations: Destination[];
}

export function SearchablePlaceSelect({
  lang,
  label,
  value,
  customMode,
  onToggleCustom,
  onChange,
  airports,
  ports,
  hotels,
  destinations,
}: SearchablePlaceSelectProps) {
  const t = UI_COPY[lang].quote;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const allOptions = useMemo<PlaceOption[]>(() => {
    const items: PlaceOption[] = [];
    for (const a of airports) {
      items.push({
        type: 'airport',
        label: lang === 'en' ? `${a.name_en} (${a.code})` : `${a.name_es} (${a.code})`,
        subtitle: `${lang === 'en' ? 'Airport' : 'Aeropuerto'} · ${a.city}, ${a.province}`,
      });
    }
    for (const p of ports) {
      items.push({
        type: 'port',
        label: lang === 'en' ? p.name_en : p.name_es,
        subtitle: `${lang === 'en' ? 'Port / Terminal' : 'Puerto / Terminal'} · ${p.city}`,
      });
    }
    for (const h of hotels) {
      items.push({
        type: 'hotel',
        label: h.name,
        subtitle: `${lang === 'en' ? 'Hotel' : 'Hotel'} · ${h.city}, ${h.province}${h.zone ? ` · ${h.zone}` : ''}`,
      });
    }
    for (const d of destinations) {
      items.push({
        type: 'destination',
        label: lang === 'en' ? d.name_en : d.name_es,
        subtitle: `${lang === 'en' ? 'Destination' : 'Destino'} · ${d.region}, ${d.province}`,
      });
    }
    return items;
  }, [airports, ports, hotels, destinations, lang]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allOptions.slice(0, 60);
    return allOptions
      .filter((o) => o.label.toLowerCase().includes(q) || o.subtitle.toLowerCase().includes(q))
      .slice(0, 80);
  }, [allOptions, search]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="text-xs font-medium text-[#B8C0CC]">{label}</label>
        <button
          type="button"
          onClick={() => {
            onToggleCustom(!customMode);
            setOpen(false);
          }}
          className="inline-flex items-center gap-1 text-xs text-[#D4AF37] hover:text-[#F3D16B] transition-colors whitespace-nowrap shrink-0"
        >
          <PenLine className="w-3 h-3" />
          <span>{customMode ? t.listSelectBtn : t.customAddressBtn}</span>
        </button>
      </div>

      {customMode ? (
        <div className="relative">
          <MapPin className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value, 'custom')}
            placeholder={t.customAddressPlaceholder}
            className="w-full pl-9 pr-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
      ) : (
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-left text-sm text-white hover:border-[#D4AF37]/60 focus:outline-none focus:border-[#D4AF37] transition-colors"
          >
            <span className={`truncate ${value ? 'text-white' : 'text-white/40'}`}>
              {value || t.searchLocationPlaceholder}
            </span>
            <ChevronDown className="w-4 h-4 text-[#D4AF37] shrink-0" />
          </button>

          {open && (
            <div className="absolute z-40 mt-1.5 w-full bg-[#121215] border border-[#D4AF37]/35 rounded-xl shadow-2xl overflow-hidden">
              <div className="p-2 border-b border-white/10 flex items-center gap-2 bg-[#0A0A0B]">
                <Search className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.searchLocationPlaceholder}
                  className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
                />
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <div className="p-3 text-xs text-[#B8C0CC]">
                    {lang === 'en' ? 'No matches. Try custom address.' : 'Sin coincidencias. Use dirección personalizada.'}
                  </div>
                ) : (
                  filtered.map((opt, idx) => (
                    <button
                      key={`${opt.type}-${opt.label}-${idx}`}
                      type="button"
                      onClick={() => {
                        onChange(opt.label, opt.type);
                        setOpen(false);
                        setSearch('');
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[#D4AF37]/15 transition-colors flex flex-col"
                    >
                      <span className="text-sm font-medium text-white truncate">{opt.label}</span>
                      <span className="text-[11px] text-[#B8C0CC] truncate">{opt.subtitle}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
