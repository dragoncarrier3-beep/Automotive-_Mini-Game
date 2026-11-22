"use client";

import { setPlayVerification } from "./store";
import type { GameId, Play } from "./types";

async function postJSON(url: string, body: unknown, timeoutMs = 5000): Promise<Response | null> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** Ask the server for a signed round token. Returns null if offline — the game still runs. */
export async function startServerSession(game: GameId): Promise<string | null> {
  const res = await postJSON("/api/session", { game }, 4000);
  if (!res?.ok) return null;
  try {
    const data = (await res.json()) as { token?: string };
    return data.token ?? null;
  } catch {
    return null;
  }
}

/** Submit a finished play for server plausibility checking and store the outcome. */
export async function verifyPlay(play: Play, token: Promise<string | null> | string | null): Promise<Play["verified"]> {
  const tok = await token;
  if (!tok) {
    setPlayVerification(play.id, "unverified", "offline");
    return "unverified";
  }
  const res = await postJSON("/api/score", {
    token: tok,
    game: play.game,
    level: play.level,
    points: play.points,
    metric: play.metric,
    detail: play.detail,
  });
  if (!res) {
    setPlayVerification(play.id, "unverified", "network");
    return "unverified";
  }
  try {
    const data = (await res.json()) as { ok: boolean; reason?: string };
    const v = data.ok ? "server" : res.status === 429 ? "unverified" : "rejected";
    setPlayVerification(play.id, v, data.reason);
    return v;
  } catch {
    setPlayVerification(play.id, "unverified", "bad-response");
    return "unverified";
  }
}
