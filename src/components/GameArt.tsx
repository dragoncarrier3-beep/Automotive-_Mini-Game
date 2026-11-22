import { CarArt } from "@/lib/content/cars";
import { LogoArt } from "@/lib/content/logos";
import type { GameId } from "@/lib/types";

export function GameArt({ id, className = "" }: { id: GameId; className?: string }) {
  switch (id) {
    case "car":
      return <CarArt k="porsche911" className={className} />;
    case "logo":
      return (
        <div className={`flex items-center justify-center gap-3 ${className}`}>
          <LogoArt k="audi" className="h-full max-h-20 w-auto" />
        </div>
      );
    case "reaction":
      return (
        <div className={`flex items-center justify-center ${className}`}>
          <div className="grid w-4/5 max-w-[220px] grid-cols-5 gap-2 rounded-xl bg-[#0b0c0f] p-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`lamp ${i < 4 ? "on" : ""}`} />
            ))}
          </div>
        </div>
      );
    case "gearshift":
      return (
        <svg viewBox="0 0 200 120" className={className} aria-hidden="true">
          <path d="M30 105 A75 75 0 0 1 170 105" fill="none" stroke="#2a2f39" strokeWidth="12" strokeLinecap="round" />
          <path d="M133 38 A75 75 0 0 1 152 58" fill="none" stroke="#22c55e" strokeWidth="12" />
          <path d="M152 58 A75 75 0 0 1 170 105" fill="none" stroke="#e10600" strokeWidth="12" strokeLinecap="round" />
          <line x1="100" y1="105" x2="142" y2="52" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="100" cy="105" r="8" fill="#fff" />
          <text x="100" y="88" textAnchor="middle" fill="#f4f5f7" fontSize="26" fontWeight="700" fontFamily="var(--font-chakra)">
            4
          </text>
        </svg>
      );
    case "quiz":
      return (
        <svg viewBox="0 0 200 120" className={className} aria-hidden="true">
          <defs>
            <pattern id="chk" width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#f4f5f7" />
              <rect x="8" y="8" width="8" height="8" fill="#f4f5f7" />
            </pattern>
          </defs>
          <path d="M40 20 Q80 6 120 20 T190 20 V80 Q150 66 120 80 T40 80 Z" fill="url(#chk)" opacity=".9" />
          <line x1="40" y1="16" x2="40" y2="112" stroke="#9ba2ae" strokeWidth="4" />
          <circle cx="150" cy="96" r="18" fill="#f5c542" />
          <text x="150" y="104" textAnchor="middle" fontSize="24" fontWeight="800" fill="#111">
            ?
          </text>
        </svg>
      );
    case "engine":
      return (
        <svg viewBox="0 0 200 120" className={className} aria-hidden="true">
          {Array.from({ length: 28 }).map((_, i) => {
            const h = 10 + Math.abs(Math.sin(i * 0.7) * 38) + (i % 3) * 6;
            return <rect key={i} x={18 + i * 6} y={60 - h / 2} width="3.5" height={h} rx="1.5" fill={i > 8 && i < 18 ? "#60a5fa" : "#3a404c"} />;
          })}
        </svg>
      );
  }
}
