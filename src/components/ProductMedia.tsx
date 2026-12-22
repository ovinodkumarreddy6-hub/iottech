import { useState } from 'react';
import type { Product } from '../types';

interface Props {
  product: Pick<Product, 'name' | 'imageUrl' | 'svgFallbackKind' | 'category' | 'modelNumber'>;
  className?: string;
}

function ComponentSchematic({ kind }: { kind?: Product['svgFallbackKind'] }) {
  switch (kind) {
    case 'pi':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="28" y="30" width="184" height="120" rx="10" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2" />
          <rect x="44" y="42" width="110" height="12" rx="2" fill="#E2E8F0" opacity="0.25" />
          {Array.from({ length: 12 }).map((_, i) => (
            <circle key={i} cx={52 + i * 8.5} cy={48} r="1.8" fill="#06B6D4" />
          ))}
          <rect x="74" y="68" width="52" height="52" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <rect x="86" y="80" width="28" height="28" rx="2" fill="#060D1F" stroke="#06B6D4" strokeWidth="1" />
          <rect x="176" y="46" width="28" height="32" rx="2" fill="#64748B" />
          <rect x="176" y="86" width="28" height="24" rx="2" fill="#94A3B8" />
          <rect x="176" y="118" width="28" height="22" rx="2" fill="#475569" />
          <rect x="44" y="118" width="44" height="20" rx="2" fill="#334155" />
        </svg>
      );
    case 'stm':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="72" y="18" width="96" height="144" rx="8" fill="#060D1F" stroke="#1E293B" strokeWidth="2" />
          <rect x="98" y="64" width="44" height="44" rx="3" fill="#1E293B" stroke="#06B6D4" strokeWidth="1.5" />
          {Array.from({ length: 10 }).map((_, i) => (
            <g key={i}>
              <circle cx="80" cy={34 + i * 12} r="2.2" fill="#F59E0B" />
              <circle cx="160" cy={34 + i * 12} r="2.2" fill="#F59E0B" />
            </g>
          ))}
          <rect x="106" y="146" width="28" height="12" rx="2" fill="#94A3B8" />
          <circle cx="120" cy="40" r="6" fill="#06B6D4" fillOpacity="0.25" stroke="#06B6D4" strokeWidth="1.5" />
        </svg>
      );
    case 'gps':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="34" y="42" width="84" height="96" rx="6" fill="#1D4ED8" fillOpacity="0.2" stroke="#2563EB" strokeWidth="2" />
          <rect x="50" y="60" width="52" height="52" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <circle cx="76" cy="86" r="10" fill="#060D1F" />
          <path d="M118 90 C136 90 136 90 150 90" stroke="#06B6D4" strokeWidth="2" strokeDasharray="4 3" />
          <rect x="150" y="48" width="56" height="84" rx="6" fill="#0B152B" stroke="#06B6D4" strokeWidth="1.5" />
          <rect x="164" y="64" width="28" height="28" rx="2" fill="#475569" />
          <circle cx="178" cy="112" r="5" fill="#06B6D4" />
        </svg>
      );
    case 'air':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="58" y="34" width="124" height="112" rx="10" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2" />
          <circle cx="120" cy="88" r="30" fill="#475569" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="120" cy="88" r="22" fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="120" cy="88" r="10" fill="#06B6D4" fillOpacity="0.2" stroke="#06B6D4" strokeWidth="1.5" />
          {[96, 112, 128, 144].map((x) => (
            <rect key={x} x={x - 2} y={146} width="4" height="14" rx="1" fill="#F59E0B" />
          ))}
        </svg>
      );
    case 'sensor':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="68" y="30" width="104" height="110" rx="8" fill="#0284C7" fillOpacity="0.16" stroke="#0284C7" strokeWidth="2" />
          <rect x="86" y="46" width="68" height="62" rx="4" fill="#06B6D4" fillOpacity="0.28" stroke="#06B6D4" strokeWidth="1.5" />
          {[0, 1, 2, 3].map((r) => (
            <line key={r} x1="96" y1={58 + r * 12} x2="144" y2={58 + r * 12} stroke="#071124" strokeOpacity="0.25" strokeWidth="2" />
          ))}
          {[100, 120, 140].map((x) => (
            <rect key={x} x={x - 3} y={140} width="6" height="18" rx="1" fill="#F59E0B" />
          ))}
        </svg>
      );
    case 'servo':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="64" y="54" width="112" height="84" rx="8" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2" />
          <rect x="46" y="72" width="18" height="12" rx="2" fill="#334155" />
          <rect x="176" y="72" width="18" height="12" rx="2" fill="#334155" />
          <circle cx="96" cy="96" r="22" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" />
          <circle cx="96" cy="96" r="8" fill="#CBD5E1" />
          <rect x="96" y="88" width="58" height="16" rx="8" fill="#E2E8F0" fillOpacity="0.9" />
          <circle cx="144" cy="96" r="3" fill="#0B152B" />
          <path d="M120 138 L120 158 M128 138 L128 158 M136 138 L136 158" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'ic':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          {[56, 76, 96, 116].map((y) => (
            <g key={y}>
              <rect x="52" y={y} width="20" height="8" rx="1" fill="#CBD5E1" />
              <rect x="168" y={y} width="20" height="8" rx="1" fill="#CBD5E1" />
            </g>
          ))}
          <rect x="70" y="38" width="100" height="104" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <path d="M108 38 A12 12 0 0 0 132 38" stroke="#06B6D4" strokeWidth="2" />
          <circle cx="88" cy="54" r="3.5" fill="#06B6D4" />
          <line x1="92" y1="86" x2="148" y2="86" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <line x1="92" y1="98" x2="136" y2="98" stroke="#06B6D4" strokeWidth="2" strokeOpacity="0.7" strokeLinecap="round" />
        </svg>
      );
    case 'display':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="26" y="42" width="188" height="96" rx="8" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2" />
          <rect x="40" y="56" width="160" height="68" rx="4" fill="#0891B2" fillOpacity="0.32" stroke="#06B6D4" strokeWidth="1.5" />
          <rect x="52" y="68" width="94" height="10" rx="2" fill="#E0F2FE" fillOpacity="0.85" />
          <rect x="52" y="88" width="128" height="10" rx="2" fill="#BAE6FD" fillOpacity="0.55" />
          {[36, 204].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="50" r="3" fill="#F59E0B" />
              <circle cx={cx} cy="130" r="3" fill="#F59E0B" />
            </g>
          ))}
        </svg>
      );
    case 'breadboard':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="24" y="42" width="192" height="96" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <line x1="36" y1="54" x2="204" y2="54" stroke="#DC2626" strokeWidth="2" />
          <line x1="36" y1="126" x2="204" y2="126" stroke="#2563EB" strokeWidth="2" />
          <rect x="34" y="86" width="172" height="8" rx="2" fill="#E2E8F0" />
          {Array.from({ length: 14 }).map((_, i) => (
            <g key={i}>
              <circle cx={42 + i * 12} cy="66" r="1.8" fill="#334155" />
              <circle cx={42 + i * 12} cy="76" r="1.8" fill="#334155" />
              <circle cx={42 + i * 12} cy="104" r="1.8" fill="#334155" />
              <circle cx={42 + i * 12} cy="114" r="1.8" fill="#334155" />
            </g>
          ))}
        </svg>
      );
    case 'tool':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="74" y="20" width="92" height="140" rx="12" fill="#0F172A" stroke="#F59E0B" strokeWidth="2" />
          <rect x="88" y="34" width="64" height="32" rx="4" fill="#94A3B8" fillOpacity="0.25" stroke="#06B6D4" strokeWidth="1.5" />
          <circle cx="120" cy="104" r="24" fill="#1E293B" stroke="#CBD5E1" strokeWidth="1.5" />
          <line x1="120" y1="84" x2="120" y2="104" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="96" cy="142" r="5" fill="#DC2626" />
          <circle cx="144" cy="142" r="5" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
        </svg>
      );
    case 'enclosure':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="42" y="42" width="156" height="96" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="2.5" />
          <rect x="54" y="54" width="132" height="72" rx="6" fill="#0F172A" stroke="#06B6D4" strokeWidth="1" strokeDasharray="4 3" />
          {[56, 184].map((x) =>
            [56, 124].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill="#F59E0B" />)
          )}
        </svg>
      );
    case 'pcb':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="46" y="34" width="148" height="112" rx="8" fill="#14532D" stroke="#22C55E" strokeWidth="2" />
          {Array.from({ length: 9 }).map((_, c) =>
            Array.from({ length: 6 }).map((__, r) => (
              <circle key={`${c}-${r}`} cx={64 + c * 14} cy={52 + r * 14} r="2" fill="#FDE68A" fillOpacity="0.8" />
            ))
          )}
        </svg>
      );
    case 'power':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="54" y="46" width="132" height="88" rx="8" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2" />
          <rect x="70" y="64" width="24" height="36" rx="3" fill="#CBD5E1" />
          <circle cx="132" cy="86" r="14" fill="#1E293B" stroke="#06B6D4" strokeWidth="1.5" />
          <rect x="156" y="60" width="18" height="22" rx="2" fill="#F59E0B" />
          <rect x="156" y="96" width="18" height="22" rx="2" fill="#F59E0B" />
        </svg>
      );
    case 'drone':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <line x1="60" y1="44" x2="180" y2="136" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          <line x1="180" y1="44" x2="60" y2="136" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          <line x1="60" y1="44" x2="180" y2="136" stroke="#06B6D4" strokeWidth="2" strokeDasharray="6 6" />
          <line x1="180" y1="44" x2="60" y2="136" stroke="#06B6D4" strokeWidth="2" strokeDasharray="6 6" />
          {[
            [60, 44],
            [180, 44],
            [60, 136],
            [180, 136],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="26" stroke="#06B6D4" strokeWidth="1.5" strokeOpacity="0.65" fill="#06B6D4" fillOpacity="0.08" />
              <circle cx={cx} cy={cy} r="9" fill="#0B152B" stroke="#F59E0B" strokeWidth="2" />
              <line x1={cx - 22} y1={cy} x2={cx + 22} y2={cy} stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
          <rect x="92" y="68" width="56" height="44" rx="8" fill="#0B152B" stroke="#3B82F6" strokeWidth="2" />
          <rect x="106" y="79" width="28" height="22" rx="3" fill="#1E293B" stroke="#06B6D4" strokeWidth="1.2" />
        </svg>
      );
    case 'car':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          {[
            [42, 42],
            [176, 42],
            [42, 110],
            [176, 110],
          ].map(([x, y], idx) => (
            <rect key={idx} x={x} y={y} width="22" height="28" rx="5" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          ))}
          <rect x="64" y="32" width="112" height="116" rx="14" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2.5" />
          <rect x="82" y="64" width="76" height="52" rx="6" fill="#1E293B" stroke="#06B6D4" strokeWidth="1.5" />
          <rect x="86" y="38" width="68" height="16" rx="4" fill="#0284C7" fillOpacity="0.28" stroke="#06B6D4" strokeWidth="1.2" />
          <circle cx="102" cy="46" r="5" fill="#E2E8F0" />
          <circle cx="138" cy="46" r="5" fill="#E2E8F0" />
          <rect x="96" y="124" width="48" height="14" rx="3" fill="#F59E0B" fillOpacity="0.85" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" fill="none" aria-hidden="true">
          <rect x="44" y="36" width="152" height="108" rx="12" fill="#0B152B" stroke="#1E3A5F" strokeWidth="2" />
          <rect x="80" y="60" width="80" height="60" rx="6" fill="#1E293B" stroke="#06B6D4" strokeWidth="1.5" />
          <circle cx="120" cy="90" r="14" stroke="#06B6D4" strokeWidth="2" strokeDasharray="4 3" />
          {[60, 84, 108, 132, 156, 180].map((x) => (
            <circle key={x} cx={x} cy={132} r="2.5" fill="#F59E0B" />
          ))}
        </svg>
      );
  }
}

export function ProductMedia({ product, className = '' }: Props) {
  const [failed, setFailed] = useState(false);

  if (!product.imageUrl || failed) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center bg-[#EDF2F7] dark:bg-[#0D1A33] p-6 select-none ${className}`}>
        <ComponentSchematic kind={product.svgFallbackKind} />
        <span className="mt-2 font-mono text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] tracking-tight">
          {product.modelNumber || product.category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
