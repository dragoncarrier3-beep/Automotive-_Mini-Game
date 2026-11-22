/*
 * Original, simplified side-profile illustrations used ONLY as demo artwork.
 * Production photos are uploaded and licensed by the client via the admin dashboard.
 */
import { useId, type ReactNode } from "react";

type CarSpec = {
  color: string;
  body: string;
  windows: string[];
  wheels: [number, number];
  r: number | [number, number];
  extra?: (paint: string) => ReactNode;
  over?: ReactNode; // drawn after wheels
};

const CARS: Record<string, CarSpec> = {
  beetle: {
    color: "#3a9ad6",
    body: "M28,116 C26,100 34,92 52,90 C60,62 94,40 150,38 C206,38 240,58 258,86 C278,88 294,98 294,116 Z",
    windows: ["M94,84 C104,60 126,51 148,51 L148,84 Z", "M156,51 C192,51 214,63 228,84 L156,84 Z"],
    wheels: [80, 240],
    r: 19,
    extra: (p) => (
      <g fill={p} stroke="rgba(0,0,0,.35)" strokeWidth="1.5">
        <path d="M44,116 C46,86 112,84 116,116 Z" />
        <path d="M204,116 C208,84 272,86 280,116 Z" />
        <rect x="112" y="108" width="96" height="8" rx="3" fill="#222" />
      </g>
    ),
  },
  porsche911: {
    color: "#f2c200",
    body: "M16,112 L18,98 C22,92 40,90 62,88 C78,86 92,82 108,72 C126,58 148,52 172,52 C206,52 238,66 268,84 C288,92 302,98 304,112 Z",
    windows: ["M118,82 C130,68 146,61 166,60 L166,82 Z", "M172,60 C198,61 220,70 238,82 L172,82 Z"],
    wheels: [72, 248],
    r: 18,
    extra: () => <ellipse cx="44" cy="88" rx="12" ry="5" fill="#fff6c8" />,
  },
  countach: {
    color: "#d40000",
    body: "M10,110 L14,96 L118,82 L168,54 L222,52 L262,74 L306,80 L308,110 Z",
    windows: ["M130,82 L170,60 L214,59 L240,80 Z"],
    wheels: [74, 246],
    r: 18,
    extra: () => <polygon points="230,84 276,82 276,94 234,96" fill="#260000" />,
  },
  defender: {
    color: "#2f5d3a",
    body: "M20,112 L20,70 L58,66 L74,38 L276,38 L280,66 L298,68 L298,112 Z",
    windows: ["M80,64 L90,44 L118,44 L118,64 Z", "M126,44 L172,44 L172,64 L126,64 Z", "M180,44 L226,44 L226,64 L180,64 Z", "M234,44 L270,44 L270,64 L234,64 Z"],
    wheels: [72, 250],
    r: 21,
    extra: () => (
      <g>
        <rect x="294" y="66" width="14" height="40" rx="5" fill="#141414" />
        <rect x="70" y="34" width="210" height="6" rx="2" fill="#e9e9e9" />
      </g>
    ),
  },
  mini: {
    color: "#c8102e",
    body: "M58,114 C56,96 62,84 82,80 L98,56 C102,50 106,48 114,48 L206,48 C214,48 218,52 220,58 L228,80 C246,82 258,90 258,114 Z",
    windows: ["M106,78 L118,58 L158,58 L158,78 Z", "M164,58 L210,58 L218,78 L164,78 Z"],
    wheels: [88, 226],
    r: 15,
    extra: () => <path d="M100,54 L102,46 C104,44 108,43 114,43 L206,43 C214,43 218,46 219,50 L220,54 Z" fill="#f4f4f4" />,
  },
  fiat500: {
    color: "#f3ead8",
    body: "M72,114 C68,96 72,86 88,82 C98,56 122,44 158,44 C198,44 224,58 238,82 C252,86 258,96 256,114 Z",
    windows: ["M106,80 C114,62 130,55 156,55 L156,80 Z", "M162,55 C190,55 210,64 222,80 L162,80 Z"],
    wheels: [100, 222],
    r: 15,
    extra: () => <rect x="120" y="40" width="70" height="6" rx="3" fill="#333" />,
  },
  mustang: {
    color: "#1f4fa3",
    body: "M12,108 L14,90 L22,84 L118,78 L152,54 L204,52 L270,78 L304,82 L306,108 Z",
    windows: ["M128,78 L157,59 L198,58 L234,78 Z"],
    wheels: [76, 248],
    r: 18,
    extra: () => <polygon points="206,88 232,86 232,96 210,98" fill="#0a1d42" />,
  },
  citroen2cv: {
    color: "#8f9aa3",
    body: "M42,114 C42,96 52,90 66,88 C70,54 102,36 156,36 C212,36 246,58 266,86 C280,90 290,100 290,114 Z",
    windows: ["M98,84 C104,58 126,48 152,48 L152,84 Z", "M158,48 C194,48 220,62 236,84 L158,84 Z"],
    wheels: [84, 232],
    r: 17,
    extra: (p) => (
      <g>
        <path d="M46,114 C46,92 70,82 116,92 L116,114 Z" fill={p} stroke="rgba(0,0,0,.35)" strokeWidth="1.5" />
        <path d="M120,38 L200,40 C206,40 212,42 214,46 L120,46 Z" fill="#3a3a3a" />
        {[52, 60].map((y) => (
          <line key={y} x1="170" y1={y + 40} x2="250" y2={y + 40} stroke="rgba(0,0,0,.3)" strokeWidth="1.5" />
        ))}
      </g>
    ),
  },
  cybertruck: {
    color: "#c3c9d1",
    body: "M14,108 L16,80 L166,30 L306,62 L306,108 Z",
    windows: ["M86,74 L166,42 L222,55 L222,74 Z"],
    wheels: [72, 250],
    r: 20,
    extra: () => (
      <g fill="#20242a">
        <polygon points="44,108 52,88 92,88 100,108" />
        <polygon points="222,108 230,88 270,88 278,108" />
      </g>
    ),
  },
  f1: {
    color: "#e10600",
    body: "M14,106 L34,104 L36,98 L110,94 L150,78 L172,74 L192,60 L232,58 L248,88 L298,92 L300,110 L14,110 Z",
    windows: [],
    wheels: [56, 262],
    r: [18, 21],
    extra: () => (
      <g>
        <rect x="4" y="108" width="68" height="6" rx="2" fill="#151515" />
        <rect x="276" y="46" width="30" height="10" rx="2" fill="#151515" />
        <rect x="288" y="54" width="6" height="40" fill="#151515" />
        <circle cx="174" cy="70" r="9" fill="#ffd400" />
        <path d="M150,76 C160,58 186,58 196,70" fill="none" stroke="#151515" strokeWidth="5" />
      </g>
    ),
  },
  vwbus: {
    color: "#e8622c",
    body: "M26,114 L26,56 C26,36 40,26 62,26 L282,26 C294,26 298,36 298,52 L298,114 Z",
    windows: ["M34,58 L34,42 C34,36 40,34 48,34 L60,34 L60,58 Z", "M70,34 L104,34 L104,58 L70,58 Z", "M112,34 L146,34 L146,58 L112,58 Z", "M154,34 L188,34 L188,58 L154,58 Z", "M196,34 L230,34 L230,58 L196,58 Z", "M238,34 L272,34 L272,58 L238,58 Z"],
    wheels: [84, 238],
    r: 17,
    extra: () => <path d="M26,70 L26,56 C26,36 40,26 62,26 L282,26 C294,26 298,36 298,52 L298,70 Z" fill="#f4f1ea" />,
  },
  paykan: {
    color: "#ebe5d6",
    body: "M12,104 L14,84 L96,78 L122,54 L210,54 L240,78 L306,82 L308,104 Z",
    windows: ["M128,78 L142,60 L166,60 L166,78 Z", "M172,60 L206,60 L228,78 L172,78 Z"],
    wheels: [78, 242],
    r: 17,
    extra: () => <line x1="16" y1="92" x2="304" y2="92" stroke="#9aa1a8" strokeWidth="2" />,
  },
  peugeot206: {
    color: "#b9bec6",
    body: "M14,104 C16,90 26,84 58,80 L122,50 L230,48 C246,48 262,58 276,78 L298,84 L300,104 Z",
    windows: ["M134,78 L138,57 L178,56 L178,78 Z", "M184,56 L226,55 C236,57 244,66 252,78 L184,78 Z"],
    wheels: [78, 238],
    r: 17,
  },
};

export function CarArt({ k, className }: { k: string; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const spec = CARS[k];
  if (!spec) return null;
  const paint = `url(#p${uid})`;
  const [r1, r2] = Array.isArray(spec.r) ? spec.r : [spec.r, spec.r];
  const cy = (r: number) => 132 - r;
  return (
    <svg viewBox="0 0 320 150" className={className} role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`p${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={spec.color} stopOpacity="1" />
          <stop offset="1" stopColor={spec.color} stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id={`w${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b7894" />
          <stop offset="1" stopColor="#16202b" />
        </linearGradient>
        <radialGradient id={`r${uid}`}>
          <stop offset="0" stopColor="#e8eaee" />
          <stop offset="1" stopColor="#8a9099" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="134" rx="150" ry="6" fill="rgba(0,0,0,.55)" />
      <rect x="0" y="0" width="320" height="150" fill="none" />
      <g>
        <path d={spec.body} fill="#0d0d0f" transform="translate(0,1.5)" opacity="0.6" />
        <path d={spec.body} fill={paint} stroke="rgba(0,0,0,.45)" strokeWidth="1.5" />
        {spec.extra?.(paint)}
        {spec.windows.map((w, i) => (
          <path key={i} d={w} fill={`url(#w${uid})`} stroke="rgba(0,0,0,.4)" strokeWidth="1" />
        ))}
      </g>
      {[
        [spec.wheels[0], r1],
        [spec.wheels[1], r2],
      ].map(([x, r]) => (
        <g key={x}>
          <circle cx={x} cy={cy(r)} r={r} fill="#111214" />
          <circle cx={x} cy={cy(r)} r={r * 0.58} fill={`url(#r${uid})`} />
          <circle cx={x} cy={cy(r)} r={r * 0.18} fill="#2a2d33" />
        </g>
      ))}
      {spec.over}
    </svg>
  );
}

export const CAR_MODELS: { key: string; fa: string; en: string; level: 1 | 2 | 3; hint: { fa: string; en: string } }[] = [
  { key: "beetle", fa: "فولکس‌واگن بیتل (قورباغه‌ای)", en: "Volkswagen Beetle", level: 1, hint: { fa: "خودروی مردمی آلمانی با گلگیرهای گرد", en: "German 'people's car' with round fenders" } },
  { key: "f1", fa: "خودروی فرمول یک", en: "Formula 1 car", level: 1, hint: { fa: "چرخ‌های بیرون از بدنه و بال عقب", en: "Open wheels and a rear wing" } },
  { key: "vwbus", fa: "فولکس‌واگن ون (T1)", en: "Volkswagen Type 2 (T1)", level: 1, hint: { fa: "ون دورنگ دهه‌ی ۶۰", en: "Two-tone 1960s van" } },
  { key: "cybertruck", fa: "تسلا سایبرتراک", en: "Tesla Cybertruck", level: 1, hint: { fa: "بدنه‌ی فولادی با خطوط کاملاً صاف", en: "Flat stainless-steel panels" } },
  { key: "porsche911", fa: "پورشه ۹۱۱", en: "Porsche 911", level: 2, hint: { fa: "موتور عقب و پشت شیب‌دار", en: "Rear engine, sloping fastback" } },
  { key: "mini", fa: "مینی کوپر کلاسیک", en: "Classic Mini Cooper", level: 2, hint: { fa: "سقف سفید و چرخ‌های کوچک در گوشه‌ها", en: "White roof, tiny wheels at the corners" } },
  { key: "defender", fa: "لندروور دیفندر", en: "Land Rover Defender", level: 2, hint: { fa: "شاسی‌بلند جعبه‌ای با زاپاس عقب", en: "Boxy off-roader with rear spare" } },
  { key: "countach", fa: "لامبورگینی کونتاش", en: "Lamborghini Countach", level: 2, hint: { fa: "طراحی گُوه‌ای دهه‌ی ۷۰ و ۸۰", en: "1970s–80s wedge design" } },
  { key: "mustang", fa: "فورد موستانگ فست‌بک", en: "Ford Mustang Fastback", level: 3, hint: { fa: "کاپوت بلند و صندوق کوتاه آمریکایی", en: "American long hood, short deck" } },
  { key: "citroen2cv", fa: "سیتروئن 2CV", en: "Citroën 2CV", level: 3, hint: { fa: "خانواده‌ی فرانسوی‌ای که «ژیان» ایرانی از آن مشتق شد", en: "The French family Iran's 'Jian' was derived from" } },
  { key: "fiat500", fa: "فیات ۵۰۰ کلاسیک", en: "Classic Fiat 500", level: 3, hint: { fa: "خودروی کوچک ایتالیایی با سقف پارچه‌ای", en: "Tiny Italian car with a fabric roof" } },
  { key: "paykan", fa: "پیکان", en: "Paykan", level: 3, hint: { fa: "«خودروی ملی» ایران برای دهه‌ها", en: "Iran's 'national car' for decades" } },
  { key: "peugeot206", fa: "پژو ۲۰۶", en: "Peugeot 206", level: 3, hint: { fa: "هاچ‌بک محبوب در خیابان‌های ایران", en: "Popular hatchback on Iranian streets" } },
];
