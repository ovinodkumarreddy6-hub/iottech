import { useRef, useState } from 'react';
import { Compass, MapPin, Minus, Plus } from 'lucide-react';
import type { LiveCoordinates } from '../types';

/**
 * Self-contained reverse-geocoding fallback & interactive pin map preview.
 *
 * Integration point: To swap in live Google Maps JavaScript API + Geocoding API,
 * replace this SVG grid canvas and `reverseGeocodeMock()` with your map loader
 * using a configured API key.
 */
export interface ReverseGeocodedAddress {
  line1: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  landmark: string;
}

const KNOWN_CAMPUS_AREAS: Array<{ lat: number; lng: number; addr: ReverseGeocodedAddress }> = [
  {
    lat: 12.9716,
    lng: 77.5946,
    addr: {
      line1: 'Hostel Block C, Room 204',
      street: 'MG Road Tech Campus, Shivajinagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
      landmark: 'Near Innovation Lab Gate 2',
    },
  },
  {
    lat: 17.385,
    lng: 78.4867,
    addr: {
      line1: 'Academic Block B, Lab 3',
      street: 'Engineering Enclave, Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      postalCode: '500034',
      landmark: 'Opposite Robotics Courtyard',
    },
  },
  {
    lat: 13.0827,
    lng: 80.2707,
    addr: {
      line1: 'Mechatronics Annex 12',
      street: 'University Road, Guindy Campus',
      city: 'Chennai',
      state: 'Tamil Nadu',
      postalCode: '600025',
      landmark: 'Next to Central Library',
    },
  },
  {
    lat: 19.076,
    lng: 72.8777,
    addr: {
      line1: 'Student Residence 4, Flat 108',
      street: 'Powai Tech Avenue, Vihar Link',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400076',
      landmark: 'Near Main Auditorium',
    },
  },
];

export function reverseGeocodeMock(lat: number, lng: number): ReverseGeocodedAddress {
  let nearest = KNOWN_CAMPUS_AREAS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const spot of KNOWN_CAMPUS_AREAS) {
    const d = Math.hypot(lat - spot.lat, lng - spot.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = spot;
    }
  }
  if (bestDist < 1.5) return nearest.addr;
  return {
    line1: 'Pin Drop Location',
    street: `Sector ${Math.abs(Math.round(lat * 100)) % 90 + 10}, Tech Park Road`,
    city: lat > 15 ? 'Hyderabad' : 'Bengaluru',
    state: lat > 15 ? 'Telangana' : 'Karnataka',
    postalCode: `${500000 + (Math.abs(Math.round((lat + lng) * 100)) % 9900)}`,
    landmark: 'Near Campus Main Gate',
  };
}

interface Props {
  center: LiveCoordinates;
  pin: LiveCoordinates;
  onPinChange: (coords: LiveCoordinates) => void;
}

export function InteractiveMapPreview({ center, pin, onPinChange }: Props) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(16);
  const [dragging, setDragging] = useState(false);

  // Geographic degrees spanned across the map viewport based on zoom
  const spanDeg = 0.012 * Math.pow(0.75, zoom - 15);

  const clampPinX = (pin.lng - center.lng) / spanDeg + 0.5;
  const clampPinY = 0.5 - (pin.lat - center.lat) / spanDeg;

  const pinPctX = Math.max(4, Math.min(96, clampPinX * 100));
  const pinPctY = Math.max(8, Math.min(92, clampPinY * 100));

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = mapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = Math.max(0.04, Math.min(0.96, (clientX - rect.left) / rect.width));
    const ry = Math.max(0.06, Math.min(0.94, (clientY - rect.top) / rect.height));
    const nextLng = Number((center.lng + (rx - 0.5) * spanDeg).toFixed(6));
    const nextLat = Number((center.lat + (0.5 - ry) * spanDeg).toFixed(6));
    onPinChange({ lat: nextLat, lng: nextLng });
  };

  return (
    <div className="rounded-xl overflow-hidden border border-[#DCE4F0] dark:border-[#1E3A5F] bg-[#E8EEF5] dark:bg-[#0D1A33]">
      <div
        ref={mapRef}
        onClick={(e) => updateFromClient(e.clientX, e.clientY)}
        onPointerMove={(e) => {
          if (dragging) updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
        className="relative h-64 sm:h-72 w-full select-none cursor-crosshair touch-none"
        role="application"
        aria-label="Interactive delivery pin map"
      >
        {/* Stylized street grid SVG */}
        <svg viewBox="0 0 600 300" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="600" height="300" className="fill-[#EBF0F7] dark:fill-[#0F1E3A]" />
          {/* Campus park blocks */}
          <rect x="40" y="34" width="120" height="80" rx="10" className="fill-[#D4ECD9] dark:fill-[#12332D]" />
          <rect x="420" y="160" width="140" height="96" rx="12" className="fill-[#D4ECD9] dark:fill-[#12332D]" />
          {/* Campus buildings */}
          <rect x="200" y="42" width="66" height="44" rx="4" className="fill-[#D4DCE8] dark:fill-[#1B2F52]" />
          <rect x="292" y="46" width="84" height="38" rx="4" className="fill-[#D4DCE8] dark:fill-[#1B2F52]" />
          <rect x="196" y="182" width="90" height="54" rx="4" className="fill-[#D4DCE8] dark:fill-[#1B2F52]" />
          <rect x="316" y="188" width="70" height="48" rx="4" className="fill-[#D4DCE8] dark:fill-[#1B2F52]" />
          <rect x="434" y="44" width="104" height="62" rx="4" className="fill-[#D4DCE8] dark:fill-[#1B2F52]" />
          <rect x="52" y="176" width="96" height="66" rx="4" className="fill-[#D4DCE8] dark:fill-[#1B2F52]" />

          {/* Secondary roads */}
          {[96, 198, 260].map((y) => (
            <line key={y} x1="0" y1={y} x2="600" y2={y} className="stroke-white dark:stroke-[#1E3A5F]" strokeWidth="8" />
          ))}
          {[178, 402].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="300" className="stroke-white dark:stroke-[#1E3A5F]" strokeWidth="8" />
          ))}

          {/* Main Avenue */}
          <path d="M 0 142 Q 220 130 600 148" fill="none" className="stroke-white dark:stroke-[#244673]" strokeWidth="14" />
          <path d="M 0 142 Q 220 130 600 148" fill="none" stroke="#06B6D4" strokeWidth="1.2" strokeDasharray="6 6" opacity="0.45" />

          {/* Road Labels */}
          <text x="24" y="138" fontSize="9" className="fill-[#64748B] dark:fill-[#94A3B8]" fontFamily="ui-sans-serif, system-ui">
            Innovation Tech Avenue
          </text>
          <text x="410" y="96" fontSize="9" className="fill-[#64748B] dark:fill-[#94A3B8]" fontFamily="ui-sans-serif, system-ui">
            Academic Block
          </text>
          <text x="58" y="214" fontSize="9" className="fill-[#64748B] dark:fill-[#94A3B8]" fontFamily="ui-sans-serif, system-ui">
            Hostel Zone
          </text>
        </svg>

        {/* Draggable Delivery Pin */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          style={{ left: `${pinPctX}%`, top: `${pinPctY}%` }}
          className="absolute -translate-x-1/2 -translate-y-full cursor-grab active:cursor-grabbing focus:outline-none"
          aria-label="Drag to adjust drop-off pin"
        >
          <div className="relative flex flex-col items-center">
            <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center shadow-lg border-2 border-white">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="w-2.5 h-2.5 bg-[#2563EB] rotate-45 -mt-1.5 border-r border-b border-white" />
            <div className="w-5 h-1.5 rounded-full bg-black/25 mt-0.5 blur-[1px]" />
          </div>
        </button>

        {/* Compass badge */}
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-[#060D1F]/90 border border-[#DCE4F0] dark:border-[#1E3A5F] text-[11px] font-medium text-[#071124] dark:text-[#E2E8F0] shadow-sm">
          <Compass className="w-3.5 h-3.5 text-[#06B6D4]" />
          Click or drag pin to fine-tune
        </div>

        {/* Zoom Controls */}
        <div className="absolute bottom-3 right-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoom((z) => Math.min(18, z + 1));
            }}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-lg bg-white/95 dark:bg-[#060D1F]/90 border border-[#DCE4F0] dark:border-[#1E3A5F] text-[#071124] dark:text-white flex items-center justify-center hover:bg-[#F1F5F9] dark:hover:bg-[#13213F]"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoom((z) => Math.max(13, z - 1));
            }}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-lg bg-white/95 dark:bg-[#060D1F]/90 border border-[#DCE4F0] dark:border-[#1E3A5F] text-[#071124] dark:text-white flex items-center justify-center hover:bg-[#F1F5F9] dark:hover:bg-[#13213F]"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white dark:bg-[#060D1F] border-t border-[#DCE4F0] dark:border-[#172544] text-xs">
        <span className="font-mono text-[#071124] dark:text-[#E2E8F0] tabular-nums">
          LAT {pin.lat.toFixed(6)} · LNG {pin.lng.toFixed(6)}
        </span>
        <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">Zoom {zoom}x</span>
      </div>
    </div>
  );
}
