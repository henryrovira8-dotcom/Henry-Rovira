import { useState } from 'react';
import { Anchor, MapPin, Plane } from 'lucide-react';
import type { Lang } from '../shared/types';

interface MapNode {
  id: string;
  x: number;
  y: number;
  kind: 'airport' | 'port' | 'region';
  labelEs: string;
  labelEn: string;
  detailEs: string;
  detailEn: string;
  quotePlaceEs: string;
  quotePlaceEn: string;
}

const NODES: MapNode[] = [
  {
    id: 'boc',
    x: 115,
    y: 74,
    kind: 'airport',
    labelEs: 'Bocas del Toro (BOC / CTD)',
    labelEn: 'Bocas del Toro (BOC / CTD)',
    detailEs: 'Isla Colón, Bastimentos, Playa Estrella y Red Frog Beach',
    detailEn: 'Isla Colon, Bastimentos, Starfish Beach & Red Frog Beach',
    quotePlaceEs: 'Isla Colón, Playa Estrella, Boca del Drago y Playa Bluff',
    quotePlaceEn: 'Isla Colon, Starfish Beach, Boca del Drago & Bluff Beach',
  },
  {
    id: 'dav',
    x: 145,
    y: 162,
    kind: 'airport',
    labelEs: 'Chiriquí · David (DAV) & Boquete',
    labelEn: 'Chiriqui · David (DAV) & Boquete',
    detailEs: 'Aeropuerto Enrique Malek, Boquete, Volcán Barú, Tierras Altas y Las Lajas',
    detailEn: 'Enrique Malek Airport, Boquete, Baru Volcano, Tierras Altas & Las Lajas',
    quotePlaceEs: 'Aeropuerto Internacional Enrique Malek (DAV)',
    quotePlaceEn: 'Enrique Malek International Airport (DAV)',
  },
  {
    id: 'veraguas',
    x: 315,
    y: 205,
    kind: 'region',
    labelEs: 'Veraguas · Santiago & Santa Catalina',
    labelEn: 'Veraguas · Santiago & Santa Catalina',
    detailEs: 'Santiago, Soná, Playa Santa Catalina y Parque Nacional Coiba',
    detailEn: 'Santiago, Sona, Santa Catalina & Coiba National Park',
    quotePlaceEs: 'Santiago, Santa Catalina y Parque Nacional Coiba',
    quotePlaceEn: 'Santiago, Santa Catalina & Coiba National Park',
  },
  {
    id: 'azuero',
    x: 428,
    y: 272,
    kind: 'region',
    labelEs: 'Azuero · Pedasí & Playa Venao',
    labelEn: 'Azuero · Pedasi & Playa Venao',
    detailEs: 'Las Tablas, Pedasí, Playa Venao e Isla Iguana',
    detailEn: 'Las Tablas, Pedasi, Playa Venao & Iguana Island',
    quotePlaceEs: 'Pedasí, Playa Venao, Isla Iguana y Las Tablas',
    quotePlaceEn: 'Pedasi, Playa Venao, Iguana Island & Las Tablas',
  },
  {
    id: 'cocle',
    x: 455,
    y: 175,
    kind: 'airport',
    labelEs: 'Coclé · Río Hato (RIH) & El Valle',
    labelEn: 'Cocle · Rio Hato (RIH) & El Valle',
    detailEs: 'Buenaventura, Playa Blanca, Bijao, Coronado y El Valle de Antón',
    detailEn: 'Buenaventura, Playa Blanca, Bijao, Coronado & El Valle de Anton',
    quotePlaceEs: 'Buenaventura / Río Hato / Playa Blanca',
    quotePlaceEn: 'Buenaventura / Rio Hato / Playa Blanca',
  },
  {
    id: 'colon',
    x: 525,
    y: 92,
    kind: 'port',
    labelEs: 'Colón 2000 · Zona Libre · Portobelo',
    labelEn: 'Colon 2000 · Free Zone · Portobelo',
    detailEs: 'Terminal Colón 2000, Puerto Cristóbal, Agua Clara y Fuerte San Lorenzo',
    detailEn: 'Colon 2000 Terminal, Cristobal Port, Agua Clara & Fort San Lorenzo',
    quotePlaceEs: 'Terminal de Cruceros de Colón 2000',
    quotePlaceEn: 'Colon 2000 Cruise Terminal',
  },
  {
    id: 'pty',
    x: 575,
    y: 146,
    kind: 'airport',
    labelEs: 'Ciudad de Panamá · Tocumen (PTY) & PAC',
    labelEn: 'Panama City · Tocumen (PTY) & PAC',
    detailEs: 'PTY, Albrook PAC, Panamá Pacífico BLB, Amador, Casco Antiguo y 75+ hoteles',
    detailEn: 'PTY, Albrook PAC, Panama Pacifico BLB, Amador, Casco Antiguo & 75+ hotels',
    quotePlaceEs: 'Aeropuerto Internacional de Tocumen (PTY)',
    quotePlaceEn: 'Tocumen International Airport (PTY)',
  },
  {
    id: 'darien',
    x: 705,
    y: 222,
    kind: 'region',
    labelEs: 'Darién · Metetí & Selva',
    labelEn: 'Darien · Meteti & Rainforest',
    detailEs: 'Expediciones privadas hacia Canopy Camp y reservas naturales de Darién',
    detailEn: 'Private expeditions to Canopy Camp and Darien nature reserves',
    quotePlaceEs: 'Darién',
    quotePlaceEn: 'Darien Rainforest',
  },
];

interface PanamaCoverageMapProps {
  lang: Lang;
  onSelectPlace: (placeName: string) => void;
}

export function PanamaCoverageMap({ lang, onSelectPlace }: PanamaCoverageMapProps) {
  const [selected, setSelected] = useState<MapNode>(NODES[6]); // Default PTY / Panama City

  return (
    <div className="bg-[#121215] border border-white/10 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="font-display text-2xl text-white">
            {lang === 'en' ? 'Republic of Panama Coverage Network' : 'Red de Cobertura Nacional en Panamá'}
          </h3>
          <p className="text-xs text-[#B8C0CC] mt-1">
            {lang === 'en'
              ? 'Select any airport, cruise port, or province hub to preview coverage and launch a quote.'
              : 'Seleccione cualquier aeropuerto, puerto o provincia para ver cobertura y cotizar.'}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#B8C0CC]">
          <span className="inline-flex items-center gap-1.5">
            <Plane className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{lang === 'en' ? 'Airports' : 'Aeropuertos'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Anchor className="w-3.5 h-3.5 text-[#F3D16B]" />
            <span>{lang === 'en' ? 'Ports' : 'Puertos'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-white" />
            <span>{lang === 'en' ? 'Destinations' : 'Destinos'}</span>
          </span>
        </div>
      </div>

      <div className="relative bg-[#0A0A0B] border border-white/10 rounded-lg overflow-hidden p-3">
        <svg viewBox="0 0 820 330" className="w-full h-auto max-h-[320px]" role="img" aria-label="Mapa de Panamá">
          {/* Caribbean & Pacific grid backdrop */}
          <defs>
            <linearGradient id="isthmusGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1E24" />
              <stop offset="100%" stopColor="#131318" />
            </linearGradient>
          </defs>
          <text x="260" y="34" fill="#64748B" fontSize="11" letterSpacing="3">
            {lang === 'en' ? 'CARIBBEAN SEA' : 'MAR CARIBE'}
          </text>
          <text x="150" y="306" fill="#64748B" fontSize="11" letterSpacing="3">
            {lang === 'en' ? 'PACIFIC OCEAN' : 'OCÉANO PACÍFICO'}
          </text>

          {/* Stylized Isthmus of Panama Silhouette */}
          <path
            d="M 64,132 L 98,88 L 145,76 L 195,102 L 265,126 L 345,134 L 420,126 L 495,96 L 555,88 L 620,104 L 705,148 L 762,188 L 748,266 L 692,250 L 642,202 L 580,164 L 518,176 L 468,205 L 456,262 L 420,282 L 382,248 L 350,214 L 270,210 L 185,190 L 116,184 L 72,165 Z"
            fill="url(#isthmusGrad)"
            stroke="#D4AF37"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Interoceanic & Pan-American connection lines */}
          <path
            d="M 145,162 L 315,205 L 455,175 L 575,146 L 705,222"
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.25"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          <line x1="525" y1="92" x2="575" y2="146" stroke="#F3D16B" strokeOpacity="0.55" strokeWidth="2" />

          {NODES.map((n) => {
            const isSelected = selected.id === n.id;
            return (
              <g
                key={n.id}
                className="cursor-pointer"
                onClick={() => setSelected(n)}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={isSelected ? 14 : 9}
                  fill={isSelected ? '#D4AF37' : '#18181D'}
                  fillOpacity={isSelected ? 0.28 : 0.9}
                  stroke={isSelected ? '#F3D16B' : '#D4AF37'}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                <circle cx={n.x} cy={n.y} r={4} fill={isSelected ? '#F3D16B' : '#D4AF37'} />
                <text
                  x={n.x}
                  y={n.y - 14}
                  textAnchor="middle"
                  fill={isSelected ? '#F3D16B' : '#E2E8F0'}
                  fontSize="10.5"
                  fontWeight={isSelected ? '600' : '500'}
                >
                  {n.id.toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Detail Bar */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
        <div>
          <div className="text-sm font-semibold text-[#F3D16B]">
            {lang === 'en' ? selected.labelEn : selected.labelEs}
          </div>
          <p className="text-xs text-[#B8C0CC] mt-0.5">
            {lang === 'en' ? selected.detailEn : selected.detailEs}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectPlace(lang === 'en' ? selected.quotePlaceEn : selected.quotePlaceEs)}
          className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0A0A0B] rounded-lg hover:bg-[#F3D16B] transition-colors whitespace-nowrap shrink-0"
        >
          {lang === 'en' ? 'Quote Transfer Here' : 'Cotizar Traslado Aquí'}
        </button>
      </div>
    </div>
  );
}
