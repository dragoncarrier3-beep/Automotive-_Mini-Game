import type { ChoiceGameId, DB, Level } from "./types";
import { dayKey, hashStr } from "./util";

/** The daily challenge is derived from the date, so every player gets the same one. */
export function dailyChallenge(date = dayKey()): { date: string; game: ChoiceGameId; level: Level; seed: number } {
  const h = hashStr(`agc-daily-${date}`);
  const games: ChoiceGameId[] = ["logo", "car", "quiz"];
  return { date, game: games[h % games.length], level: ((Math.floor(h / 7) % 3) + 1) as Level, seed: h };
}

export function dailyDoneBy(db: DB, userId: string, date = dayKey()) {
  return db.plays.find((p) => p.userId === userId && p.daily === date);
}
