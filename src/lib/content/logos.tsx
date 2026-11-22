/*
 * Simplified, hand-drawn geometric emblems used ONLY as demo artwork.
 * They are approximations for prototype purposes. Production content is
 * uploaded by the client through the admin dashboard with properly licensed assets.
 */
import { useId, type ReactNode } from "react";


function star(cx: number, cy: number, r: number, inner = 0.45): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}


export const LOGO_ART: Record<string, (SILVER: string, GOLD: string) => ReactNode> = {
  audi: (SILVER) => (
    <g fill="none" stroke={SILVER} strokeWidth="9">
      {[46, 82, 118, 154].map((x) => (
        <circle key={x} cx={x} cy="100" r="30" />
      ))}
    </g>
  ),
  mercedes: (SILVER) => (
    <g>
      <circle cx="100" cy="100" r="80" fill="none" stroke={SILVER} strokeWidth="8" />
      <path d="M100,24 L110.4,94 L165.8,138 L100,112 L34.2,138 L89.6,94 Z" fill={SILVER} />
    </g>
  ),
  mitsubishi: () => (
    <g fill="#e60012">
      {[0, 120, 240].map((r) => (
        <path key={r} d="M100,100 L80,66 L100,32 L120,66 Z" transform={`rotate(${r} 100 100)`} />
      ))}
    </g>
  ),
  toyota: (SILVER) => (
    <g fill="none" stroke={SILVER} strokeWidth="9">
      <ellipse cx="100" cy="100" rx="86" ry="58" />
      <ellipse cx="100" cy="76" rx="50" ry="22" />
      <ellipse cx="100" cy="104" rx="20" ry="52" />
    </g>
  ),
  volkswagen: () => (
    <g>
      <circle cx="100" cy="100" r="84" fill="#0b2a5b" stroke="#fff" strokeWidth="7" />
      <g fill="none" stroke="#fff" strokeWidth="11" strokeLinejoin="miter">
        <polyline points="62,32 100,108 138,32" />
        <polyline points="34,72 66,158 100,102 134,158 166,72" />
      </g>
    </g>
  ),
  hyundai: (SILVER) => (
    <g>
      <ellipse cx="100" cy="100" rx="88" ry="58" fill="none" stroke={SILVER} strokeWidth="8" />
      <g fill={SILVER}>
        <polygon points="74,62 90,62 76,140 60,140" />
        <polygon points="124,62 140,62 126,140 110,140" />
        <polygon points="80,104 124,86 122,98 78,116" />
      </g>
    </g>
  ),
  renault: (SILVER) => (
    <g fillRule="evenodd" fill={SILVER}>
      <path d="M100,18 L152,100 L100,182 L48,100 Z M100,56 L128,100 L100,144 L72,100 Z" />
    </g>
  ),
  citroen: (SILVER) => (
    <g fill="none" stroke={SILVER} strokeWidth="18" strokeLinejoin="miter" strokeLinecap="butt">
      <polyline points="40,92 100,58 160,92" />
      <polyline points="40,136 100,102 160,136" />
    </g>
  ),
  chevrolet: (SILVER, GOLD) => (
    <g>
      <polygon
        points="30,80 78,80 84,62 128,62 122,80 182,80 168,120 120,120 114,138 70,138 76,120 16,120"
        fill={GOLD}
        stroke="#e6e7ea"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </g>
  ),
  subaru: (SILVER) => (
    <g>
      <ellipse cx="100" cy="100" rx="88" ry="58" fill="#0b3b8c" stroke={SILVER} strokeWidth="5" />
      <g fill="#fff">
        <polygon points={star(66, 94, 20)} />
        <polygon points={star(112, 74, 9)} />
        <polygon points={star(136, 92, 9)} />
        <polygon points={star(154, 112, 9)} />
        <polygon points={star(120, 116, 9)} />
        <polygon points={star(96, 128, 9)} />
      </g>
    </g>
  ),
  mazda: (SILVER) => (
    <g fill="none" stroke={SILVER} strokeWidth="9" strokeLinecap="round">
      <ellipse cx="100" cy="100" rx="82" ry="64" />
      <path d="M42,124 C66,66 88,66 100,108 C112,66 134,66 158,124" />
    </g>
  ),
  opel: (SILVER) => (
    <g>
      <circle cx="100" cy="100" r="78" fill="none" stroke={SILVER} strokeWidth="9" />
      <polygon points="16,108 112,92 104,80 184,92 88,108 96,120" fill={SILVER} />
    </g>
  ),
  honda: (SILVER) => (
    <g>
      <path
        d="M36,40 Q100,30 164,40 L152,160 Q100,168 48,160 Z"
        fill="none"
        stroke={SILVER}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <g fill={SILVER}>
        <polygon points="64,52 82,50 86,148 70,150" />
        <polygon points="118,50 136,52 130,150 114,148" />
        <rect x="80" y="92" width="40" height="16" />
      </g>
    </g>
  ),
  infiniti: (SILVER) => (
    <g>
      <ellipse cx="100" cy="100" rx="88" ry="54" fill="none" stroke={SILVER} strokeWidth="8" />
      <path d="M100,56 L138,150 L100,124 L62,150 Z" fill={SILVER} />
    </g>
  ),
  bmw: (SILVER) => (
    <g>
      <circle cx="100" cy="100" r="88" fill="#111" stroke={SILVER} strokeWidth="5" />
      <path d="M100,100 L100,40 A60,60 0 0 0 40,100 Z" fill="#1c69d4" />
      <path d="M100,100 L160,100 A60,60 0 0 0 100,40 Z" fill="#fff" />
      <path d="M100,100 L100,160 A60,60 0 0 0 160,100 Z" fill="#1c69d4" />
      <path d="M100,100 L40,100 A60,60 0 0 0 100,160 Z" fill="#fff" />
      <circle cx="100" cy="100" r="60" fill="none" stroke={SILVER} strokeWidth="4" />
    </g>
  ),
  lexus: (SILVER) => (
    <g fill="none" stroke={SILVER} strokeWidth="9" strokeLinejoin="round">
      <ellipse cx="100" cy="100" rx="88" ry="60" />
      <path d="M92,46 L70,140 L158,140" />
    </g>
  ),
  mini: (SILVER) => (
    <g>
      <g fill={SILVER}>
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={14 + i * 8} y={78 + i * 12} width={48 - i * 8} height="7" rx="3" />
            <rect x={138} y={78 + i * 12} width={48 - i * 8} height="7" rx="3" />
          </g>
        ))}
      </g>
      <circle cx="100" cy="100" r="38" fill="#111" stroke={SILVER} strokeWidth="7" />
      <rect x="74" y="92" width="52" height="16" rx="3" fill={SILVER} />
    </g>
  ),
  volvo: (SILVER) => (
    <g>
      <circle cx="94" cy="106" r="62" fill="none" stroke={SILVER} strokeWidth="12" />
      <polygon points="138,62 176,24 182,74 166,58" fill={SILVER} />
      <line x1="138" y1="62" x2="168" y2="34" stroke={SILVER} strokeWidth="12" />
      <rect x="14" y="94" width="160" height="24" fill="#0f2a63" stroke={SILVER} strokeWidth="3" transform="rotate(-8 94 106)" />
    </g>
  ),
};

export function LogoArt({ k, className }: { k: string; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const art = LOGO_ART[k];
  const silver = `url(#s${uid})`;
  const gold = `url(#g${uid})`;
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`s${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5f6f8" />
          <stop offset="0.5" stopColor="#a9afb8" />
          <stop offset="1" stopColor="#e3e6ea" />
        </linearGradient>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4d27a" />
          <stop offset="1" stopColor="#c08a1e" />
        </linearGradient>
      </defs>
      {art ? art(silver, gold) : null}
    </svg>
  );
}

export const LOGO_BRANDS: { key: string; fa: string; en: string; level: 1 | 2 | 3 }[] = [
  { key: "audi", fa: "آئودی", en: "Audi", level: 1 },
  { key: "mercedes", fa: "مرسدس‌بنز", en: "Mercedes-Benz", level: 1 },
  { key: "bmw", fa: "ب‌ام‌و", en: "BMW", level: 1 },
  { key: "toyota", fa: "تویوتا", en: "Toyota", level: 1 },
  { key: "volkswagen", fa: "فولکس‌واگن", en: "Volkswagen", level: 1 },
  { key: "mitsubishi", fa: "میتسوبیشی", en: "Mitsubishi", level: 1 },
  { key: "hyundai", fa: "هیوندای", en: "Hyundai", level: 2 },
  { key: "renault", fa: "رنو", en: "Renault", level: 2 },
  { key: "chevrolet", fa: "شورولت", en: "Chevrolet", level: 2 },
  { key: "honda", fa: "هوندا", en: "Honda", level: 2 },
  { key: "volvo", fa: "ولوو", en: "Volvo", level: 2 },
  { key: "mini", fa: "مینی", en: "MINI", level: 2 },
  { key: "citroen", fa: "سیتروئن", en: "Citroën", level: 3 },
  { key: "subaru", fa: "سوبارو", en: "Subaru", level: 3 },
  { key: "mazda", fa: "مزدا", en: "Mazda", level: 3 },
  { key: "opel", fa: "اوپل", en: "Opel", level: 3 },
  { key: "infiniti", fa: "اینفینیتی", en: "Infiniti", level: 3 },
  { key: "lexus", fa: "لکسوس", en: "Lexus", level: 3 },
];
