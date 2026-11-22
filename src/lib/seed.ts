import { CAR_MODELS } from "./content/cars";
import { LOGO_BRANDS } from "./content/logos";
import { QUIZ_CATEGORIES, QUIZ_ROWS } from "./content/quiz";
import { choicePoints, reactionPoints } from "./games";
import { gearScore } from "./gearPhysics";
import type { Category, DB, GameId, Level, Play, Question, User } from "./types";
import { rng, shuffle, startOfDay } from "./util";

/** All seed data is fictional sample data and fully deterministic. */
const SEED = 20261122;

const PLAYERS: [string, string, string, string][] = [
  // id, username, Persian display name, avatar
  ["u-reza", "turbo_reza", "رضا تهرانی", "helmet-red"],
  ["u-nilou", "nilou_gt", "نیلوفر احمدی", "helmet-white"],
  ["u-kian", "kian_v8", "کیان مرادی", "helmet-blue"],
  ["u-parisa", "parisa_rs", "پریسا صالحی", "helmet-gold"],
  ["u-dariush", "dari_drift", "داریوش کاظمی", "helmet-green"],
  ["u-maryam", "apex_maryam", "مریم نوری", "helmet-purple"],
  ["u-omid", "omid_206", "امید رستمی", "helmet-orange"],
  ["u-shirin", "shirin_f1", "شیرین فرهادی", "helmet-red"],
  ["u-babak", "babak_boxer", "بابک جعفری", "helmet-blue"],
  ["u-leila", "leila_launch", "لیلا حسینی", "helmet-white"],
];

export const DEMO_PLAYER_ID = "u-arman";
export const DEMO_ADMIN_ID = "u-sara";
export const GUEST_ID = "guest";

function categories(): Category[] {
  return [
    { id: "c-classic", game: "car", name: { fa: "کلاسیک‌ها", en: "Classics" } },
    { id: "c-modern", game: "car", name: { fa: "مدرن", en: "Modern" } },
    { id: "c-iran", game: "car", name: { fa: "خیابان‌های ایران", en: "Iranian streets" } },
    { id: "c-race", game: "car", name: { fa: "مسابقه‌ای", en: "Racing" } },
    { id: "l-eu", game: "logo", name: { fa: "برندهای اروپایی", en: "European brands" } },
    { id: "l-asia", game: "logo", name: { fa: "برندهای آسیایی", en: "Asian brands" } },
    { id: "l-us", game: "logo", name: { fa: "برندهای آمریکایی", en: "American brands" } },
    { id: "e-sport", game: "engine", name: { fa: "اسپرت و سوپراسپرت", en: "Sports & supercars" } },
    { id: "e-classic", game: "engine", name: { fa: "کلاسیک", en: "Classic" } },
    ...QUIZ_CATEGORIES.map((c) => ({ id: c.id, game: "quiz" as const, name: { fa: c.fa, en: c.en } })),
  ];
}

const LOGO_CAT: Record<string, string> = {
  chevrolet: "l-us",
  toyota: "l-asia",
  mitsubishi: "l-asia",
  hyundai: "l-asia",
  honda: "l-asia",
  subaru: "l-asia",
  mazda: "l-asia",
  infiniti: "l-asia",
  lexus: "l-asia",
};
const CAR_CAT: Record<string, string> = {
  beetle: "c-classic",
  vwbus: "c-classic",
  mini: "c-classic",
  citroen2cv: "c-classic",
  fiat500: "c-classic",
  mustang: "c-classic",
  countach: "c-classic",
  porsche911: "c-modern",
  defender: "c-modern",
  cybertruck: "c-modern",
  f1: "c-race",
  paykan: "c-iran",
  peugeot206: "c-iran",
};

function questions(base: number): Question[] {
  const r = rng(SEED + 1);
  const out: Question[] = [];
  const stats = () => {
    const shown = 20 + Math.floor(r() * 140);
    return { shown, correct: Math.floor(shown * (0.25 + r() * 0.65)) };
  };
  const pick4 = <T extends { key: string }>(pool: T[], correct: T) => {
    const others = shuffle(pool.filter((p) => p.key !== correct.key), r).slice(0, 3);
    const opts = shuffle([correct, ...others], r);
    return { opts, correctIndex: opts.indexOf(correct) };
  };

  LOGO_BRANDS.forEach((b, i) => {
    const { opts, correctIndex } = pick4(LOGO_BRANDS, b);
    out.push({
      id: `q-logo-${b.key}`,
      game: "logo",
      categoryId: LOGO_CAT[b.key] ?? "l-eu",
      difficulty: b.level,
      prompt: { fa: "این نشان متعلق به کدام برند است؟", en: "Which brand does this emblem belong to?" },
      media: { kind: "logo", key: b.key },
      options: opts.map((o) => ({ fa: o.fa, en: o.en })),
      correctIndex,
      published: true,
      createdAt: base - (40 - i) * 3600000,
      updatedAt: base - (40 - i) * 3600000,
      ...stats(),
    });
  });

  CAR_MODELS.forEach((c, i) => {
    const { opts, correctIndex } = pick4(CAR_MODELS, c);
    out.push({
      id: `q-car-${c.key}`,
      game: "car",
      categoryId: CAR_CAT[c.key] ?? "c-modern",
      difficulty: c.level,
      prompt: { fa: "این کدام خودرو است؟", en: "Which car is this?" },
      media: { kind: "car", key: c.key },
      options: opts.map((o) => ({ fa: o.fa, en: o.en })),
      correctIndex,
      hint: c.hint,
      published: true,
      createdAt: base - (30 - i) * 3600000,
      updatedAt: base - (30 - i) * 3600000,
      ...stats(),
    });
  });

  QUIZ_ROWS.forEach((q, i) => {
    out.push({
      id: `q-quiz-${i + 1}`,
      game: "quiz",
      categoryId: q.cat,
      difficulty: q.lvl,
      prompt: { fa: q.q[0], en: q.q[1] },
      media: { kind: "none" },
      options: q.o.map(([fa, en]) => ({ fa, en })),
      correctIndex: q.a,
      explanation: q.x ? { fa: q.x[0], en: q.x[1] } : undefined,
      // Two items kept as drafts to demonstrate the publish workflow.
      published: i !== 25 && i !== 29,
      createdAt: base - (60 - i) * 3600000,
      updatedAt: base - (60 - i) * 3600000,
      ...stats(),
    });
  });
  return out;
}

function users(base: number): User[] {
  return [
    { id: GUEST_ID, username: "guest", displayName: "مهمان", role: "player", avatar: "helmet-white", createdAt: base, isGuest: true },
    { id: DEMO_PLAYER_ID, username: "arman", displayName: "آرمان رحیمی", role: "player", avatar: "helmet-red", createdAt: base - 21 * 86400000, demoAccount: true },
    { id: DEMO_ADMIN_ID, username: "sara_admin", displayName: "سارا کریمی", role: "admin", avatar: "helmet-gold", createdAt: base - 40 * 86400000, demoAccount: true },
    ...PLAYERS.map(([id, username, displayName, avatar], i) => ({
      id,
      username,
      displayName,
      role: "player" as const,
      avatar,
      createdAt: base - (35 - i) * 86400000,
      seeded: true,
    })),
  ];
}

function plays(base: number): Play[] {
  const r = rng(SEED + 2);
  const out: Play[] = [];
  const skill = new Map<string, number>();
  const mk = (userId: string, game: GameId, ts: number, s: number): Play => {
    const level = (1 + Math.floor(r() * 3)) as Level;
    if (game === "reaction") {
      const ms = Math.round(170 + (1 - s) * 140 + r() * 80);
      return { id: `p-${out.length}`, userId, game, level: 1, points: reactionPoints(ms), metric: ms, detail: { ms }, verified: "seed", createdAt: ts };
    }
    if (game === "gearshift") {
      const shifts = 3 + Math.floor(r() * 2);
      const perfect = Math.min(shifts, Math.floor(s * 3 + r() * 2));
      const good = Math.max(0, Math.min(shifts - perfect, 1));
      const time = +(13.4 - s * 1.1 - perfect * 0.05 + r() * 0.4).toFixed(2);
      const points = gearScore(time, perfect, good, shifts, level);
      return { id: `p-${out.length}`, userId, game, level, points, metric: points, detail: { time, perfect, good, shifts }, verified: "seed", createdAt: ts };
    }
    const total = 10;
    const correct = Math.min(total, Math.round(total * (0.35 + s * 0.5 + r() * 0.2)));
    let points = 0;
    let streak = 0;
    let best = 0;
    for (let i = 0; i < total; i++) {
      if (i < correct) {
        streak++;
        best = Math.max(best, streak);
        points += choicePoints(level, 0.3 + r() * 0.6, streak, false);
      } else streak = 0;
    }
    return { id: `p-${out.length}`, userId, game, level, points, metric: points, detail: { correct, total, bestStreak: best }, verified: "seed", createdAt: ts };
  };

  const games: GameId[] = ["car", "logo", "reaction", "reaction", "quiz", "gearshift"];
  PLAYERS.forEach(([id], i) => {
    const s = 0.35 + r() * 0.6;
    skill.set(id, s);
    const n = 8 + Math.floor(r() * 9);
    for (let k = 0; k < n; k++) {
      const daysAgo = k < 2 && i < 7 ? 0 : Math.floor(r() * 20);
      const ts = daysAgo === 0 ? Math.max(startOfDay(base) + 60000 * (k + 1), base - Math.floor(r() * 5) * 3600000 - 600000) : base - daysAgo * 86400000 - Math.floor(r() * 12) * 3600000;
      out.push(mk(id, games[Math.floor(r() * games.length)], ts, s));
    }
  });

  // Demo player history: lively but not dominant.
  const demo: [GameId, number][] = [
    ["reaction", 9],
    ["logo", 7],
    ["car", 5],
    ["reaction", 3],
    ["quiz", 2],
    ["logo", 1],
  ];
  demo.forEach(([g, d]) => out.push(mk(DEMO_PLAYER_ID, g, base - d * 86400000 - 3 * 3600000, 0.6)));
  return out.sort((a, b) => a.createdAt - b.createdAt);
}

export function createSeed(now = Date.now()): DB {
  return {
    version: 3,
    seededAt: now,
    users: users(now),
    sessionUserId: GUEST_ID,
    questions: questions(now),
    categories: categories(),
    plays: plays(now),
    settings: { lang: "fa", digits: "fa", sound: true, presentation: false },
  };
}
