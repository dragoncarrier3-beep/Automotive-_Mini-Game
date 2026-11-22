import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { MAX_PER_QUESTION, reactionPoints } from "../games";
import { gearScore } from "../gearPhysics";

/**
 * Stateless score plausibility checks for the demo.
 * A signed session token proves when a round started (server clock), so the
 * client cannot claim a run that finished faster than physically possible.
 *
 * Production adds: single-use tokens stored in PostgreSQL, server-held answer
 * keys (questions served one at a time), per-account rate limits in Redis.
 */
const GAMES = ["car", "logo", "quiz", "engine", "reaction", "gearshift"] as const;
type Game = (typeof GAMES)[number];

const DEFAULT_SECRET = "agc-demo-secret-change-me";
export const secretConfigured = () => !!process.env.SCORE_SIGNING_SECRET && process.env.SCORE_SIGNING_SECRET !== DEFAULT_SECRET;
const secret = () => process.env.SCORE_SIGNING_SECRET || DEFAULT_SECRET;

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function isGame(g: unknown): g is Game {
  return typeof g === "string" && (GAMES as readonly string[]).includes(g);
}

export function issueToken(game: Game): { token: string; issuedAt: number } {
  const issuedAt = Date.now();
  const payload = b64(JSON.stringify({ g: game, t: issuedAt, n: randomBytes(9).toString("base64url") }));
  return { token: `${payload}.${sign(payload)}`, issuedAt };
}

function readToken(token: unknown): { g: Game; t: number } | null {
  if (typeof token !== "string" || token.length > 400) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!isGame(data.g) || typeof data.t !== "number") return null;
    return { g: data.g, t: data.t };
  } catch {
    return null;
  }
}

export type Submission = {
  token: unknown;
  game: unknown;
  level: unknown;
  points: unknown;
  metric: unknown;
  detail: Record<string, unknown> | undefined;
};

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);

export function checkScore(s: Submission): { ok: true } | { ok: false; reason: string } {
  const tok = readToken(s.token);
  if (!tok) return { ok: false, reason: "invalid-token" };
  if (tok.g !== s.game) return { ok: false, reason: "game-mismatch" };
  const elapsed = Date.now() - tok.t;
  if (elapsed > 2 * 3600_000) return { ok: false, reason: "token-expired" };
  const points = n(s.points);
  const metric = n(s.metric);
  const level = n(s.level);
  const d = s.detail ?? {};
  if (!(points >= 0) || !(level >= 1 && level <= 3)) return { ok: false, reason: "bad-values" };

  switch (tok.g) {
    case "reaction": {
      const ms = n(d.ms);
      if (!(ms >= 100 && ms <= 1500) || metric !== ms) return { ok: false, reason: "reaction-out-of-range" };
      if (points !== reactionPoints(ms)) return { ok: false, reason: "points-mismatch" };
      // Five lamps light one per second, then a random hold: at least ~4.5 s.
      if (elapsed < 4300) return { ok: false, reason: "too-fast-sequence" };
      return { ok: true };
    }
    case "gearshift": {
      const time = n(d.time);
      if (!(time >= 9 && time <= 60)) return { ok: false, reason: "time-out-of-range" };
      const shifts = n(d.shifts);
      const perfect = n(d.perfect);
      const good = n(d.good);
      if (!(shifts >= 0 && shifts <= 5 && perfect >= 0 && good >= 0 && perfect + good <= shifts)) return { ok: false, reason: "bad-shifts" };
      if (metric !== points || points !== gearScore(time, perfect, good, shifts, level as 1 | 2 | 3)) return { ok: false, reason: "points-mismatch" };
      // Countdown (~3 s) + the run itself must have taken real time.
      if (elapsed < time * 1000 + 2000) return { ok: false, reason: "run-faster-than-clock" };
      return { ok: true };
    }
    default: {
      const total = n(d.total);
      const correct = n(d.correct);
      if (!(total >= 1 && total <= 20) || !(correct >= 0 && correct <= total)) return { ok: false, reason: "bad-round" };
      if (points > correct * MAX_PER_QUESTION || metric !== points) return { ok: false, reason: "points-too-high" };
      if (elapsed < total * 700) return { ok: false, reason: "answered-too-fast" };
      return { ok: true };
    }
  }
}

/* Best-effort in-memory rate limit (per server instance). Production: Redis / edge WAF. */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "anon";
}
