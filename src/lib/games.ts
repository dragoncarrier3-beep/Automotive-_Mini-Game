import type { DictKey } from "./i18n";
import type { ChoiceGameId, DB, GameId, Level, Play } from "./types";

export type GameMeta = {
  id: GameId;
  kind: "choice" | "reaction" | "gearshift";
  phase: 1 | 2;
  cat: "knowledge" | "skill";
  isNew?: boolean;
  lowerIsBetter?: boolean;
  name: DictKey;
  desc: DictKey;
  accent: string;
};

export const GAMES: GameMeta[] = [
  { id: "car", kind: "choice", phase: 1, cat: "knowledge", name: "g_car", desc: "g_car_d", accent: "#e10600" },
  { id: "logo", kind: "choice", phase: 1, cat: "knowledge", name: "g_logo", desc: "g_logo_d", accent: "#f5f6f8" },
  { id: "reaction", kind: "reaction", phase: 1, cat: "skill", lowerIsBetter: true, name: "g_reaction", desc: "g_reaction_d", accent: "#ff3b30" },
  { id: "gearshift", kind: "gearshift", phase: 2, cat: "skill", isNew: true, name: "g_gearshift", desc: "g_gearshift_d", accent: "#22c55e" },
  { id: "quiz", kind: "choice", phase: 2, cat: "knowledge", isNew: true, name: "g_quiz", desc: "g_quiz_d", accent: "#f5c542" },
  { id: "engine", kind: "choice", phase: 2, cat: "knowledge", name: "g_engine", desc: "g_engine_d", accent: "#60a5fa" },
];

export const GAME_IDS = GAMES.map((g) => g.id);
export const gameMeta = (id: GameId) => GAMES.find((g) => g.id === id)!;
export const isChoiceGame = (id: GameId): id is ChoiceGameId => gameMeta(id).kind === "choice";

/* ---------- Scoring (mirrored by the server plausibility check) ---------- */

export const ROUND_SIZE = 10;
export const TIMER_SEC: Record<Level, number> = { 1: 20, 2: 12, 3: 8 };
export const BASE_POINTS: Record<Level, number> = { 1: 100, 2: 150, 3: 200 };
export const MAX_PER_QUESTION = 350;

export function choicePoints(level: Level, remainingFrac: number, streak: number, hinted: boolean): number {
  const streakBonus = streak >= 3 ? Math.min(100, 25 * (streak - 2)) : 0;
  const raw = BASE_POINTS[level] + Math.round(50 * Math.max(0, Math.min(1, remainingFrac))) + streakBonus;
  return Math.round(raw * (hinted ? 0.7 : 1));
}

export function reactionPoints(ms: number): number {
  return Math.max(0, Math.round(1000 - ms * 2));
}

/* ---------- Leaderboards ---------- */

export type Period = "day" | "week" | "all";

export function inPeriod(ts: number, period: Period, now = Date.now()): boolean {
  if (period === "all") return true;
  if (period === "day") {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return ts >= d.getTime();
  }
  return ts >= now - 7 * 86400000;
}

export function publicPlays(db: DB): Play[] {
  const ok = new Set(db.users.filter((u) => !u.isGuest && !u.banned).map((u) => u.id));
  return db.plays.filter(
    (p) => ok.has(p.userId) && !p.hidden && (p.verified === "server" || p.verified === "seed") && !p.detail.jumpStart,
  );
}

export type BoardRow = { userId: string; value: number; plays: number };

export function board(db: DB, game: GameId | "overall", period: Period): BoardRow[] {
  const plays = publicPlays(db).filter((p) => inPeriod(p.createdAt, period));
  const by = new Map<string, BoardRow>();
  if (game === "overall") {
    for (const p of plays) {
      const r = by.get(p.userId) ?? { userId: p.userId, value: 0, plays: 0 };
      r.value += p.points;
      r.plays++;
      by.set(p.userId, r);
    }
    return [...by.values()].sort((a, b) => b.value - a.value);
  }
  const lower = !!gameMeta(game).lowerIsBetter;
  for (const p of plays.filter((x) => x.game === game)) {
    const r = by.get(p.userId);
    if (!r) by.set(p.userId, { userId: p.userId, value: p.metric, plays: 1 });
    else {
      r.plays++;
      r.value = lower ? Math.min(r.value, p.metric) : Math.max(r.value, p.metric);
    }
  }
  return [...by.values()].sort((a, b) => (lower ? a.value - b.value : b.value - a.value));
}

export function personalBest(db: DB, userId: string, game: GameId): number | null {
  const lower = !!gameMeta(game).lowerIsBetter;
  const vals = db.plays
    .filter((p) => p.userId === userId && p.game === game && p.verified !== "rejected" && !p.detail.jumpStart)
    .map((p) => p.metric);
  if (!vals.length) return null;
  return lower ? Math.min(...vals) : Math.max(...vals);
}

export function totalPoints(db: DB, userId: string): number {
  return db.plays
    .filter((p) => p.userId === userId && p.verified !== "rejected" && !p.hidden)
    .reduce((s, p) => s + p.points, 0);
}

/* ---------- Achievements (derived from play history; nothing extra stored) ---------- */

export type Achievement = { id: string; name: { fa: string; en: string }; desc: { fa: string; en: string }; icon: string; test: (plays: Play[], total: number) => boolean };

const num = (v: unknown) => (typeof v === "number" ? v : 0);

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first", icon: "flag", name: { fa: "اولین دور", en: "First Lap" }, desc: { fa: "اولین بازی را انجام بده", en: "Finish your first game" }, test: (p) => p.length > 0 },
  { id: "r250", icon: "bolt", name: { fa: "واکنش سریع", en: "Quick Reflexes" }, desc: { fa: "واکنش زیر ۲۵۰ میلی‌ثانیه", en: "React under 250 ms" }, test: (p) => p.some((x) => x.game === "reaction" && !x.detail.jumpStart && x.metric <= 250) },
  { id: "r200", icon: "bolt", name: { fa: "باشگاه زیر ۲۰۰", en: "Sub-200 Club" }, desc: { fa: "واکنش زیر ۲۰۰ میلی‌ثانیه", en: "React under 200 ms" }, test: (p) => p.some((x) => x.game === "reaction" && !x.detail.jumpStart && x.metric <= 200) },
  { id: "streak5", icon: "fire", name: { fa: "پنج‌تایی", en: "Hot Streak" }, desc: { fa: "۵ پاسخ درست پیاپی", en: "5 correct answers in a row" }, test: (p) => p.some((x) => num(x.detail.bestStreak) >= 5) },
  { id: "perfect", icon: "star", name: { fa: "دور بی‌نقص", en: "Perfect Round" }, desc: { fa: "همه‌ی سؤال‌های یک دور را درست بزن", en: "Answer every question in a round" }, test: (p) => p.some((x) => num(x.detail.total) >= 8 && x.detail.correct === x.detail.total) },
  { id: "logohard", icon: "shield", name: { fa: "کارشناس لوگو", en: "Logo Expert" }, desc: { fa: "۸ پاسخ درست در لوگو، سطح سخت", en: "8+ correct in Logo on Hard" }, test: (p) => p.some((x) => x.game === "logo" && x.level === 3 && num(x.detail.correct) >= 8) },
  { id: "allround", icon: "grid", name: { fa: "همه‌فن‌حریف", en: "All-Rounder" }, desc: { fa: "هر سه بازی فاز ۱ را بازی کن", en: "Play all three Phase 1 games" }, test: (p) => ["car", "logo", "reaction"].every((g) => p.some((x) => x.game === g)) },
  { id: "daily", icon: "calendar", name: { fa: "راننده‌ی هر روز", en: "Daily Driver" }, desc: { fa: "یک چالش روزانه را کامل کن", en: "Complete a daily challenge" }, test: (p) => p.some((x) => !!x.daily) },
  { id: "shift", icon: "gauge", name: { fa: "تعویض طلایی", en: "Golden Shift" }, desc: { fa: "۳ تعویض عالی در یک دور", en: "3 perfect shifts in one run" }, test: (p) => p.some((x) => x.game === "gearshift" && num(x.detail.perfect) >= 3) },
  { id: "pts5k", icon: "trophy", name: { fa: "۵ هزاری", en: "5K Points" }, desc: { fa: "۵٬۰۰۰ امتیاز کل جمع کن", en: "Earn 5,000 total points" }, test: (_p, total) => total >= 5000 },
];

export function unlockedAchievements(db: DB, userId: string): Set<string> {
  const plays = db.plays.filter((p) => p.userId === userId && p.verified !== "rejected");
  const total = totalPoints(db, userId);
  return new Set(ACHIEVEMENTS.filter((a) => a.test(plays, total)).map((a) => a.id));
}
