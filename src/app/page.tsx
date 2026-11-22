"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { GameArt } from "@/components/GameArt";
import { Icon } from "@/components/Icon";
import { PlaySummary } from "@/components/PlaySummary";
import { Avatar, Empty } from "@/components/ui";
import { dailyChallenge, dailyDoneBy } from "@/lib/daily";
import { board, GAMES, gameMeta, personalBest, totalPoints, unlockedAchievements } from "@/lib/games";
import { timeAgo } from "@/lib/timeago";
import { fmtDuration, msToMidnight } from "@/lib/util";

function useCountdown() {
  const [ms, setMs] = useState(msToMidnight());
  useEffect(() => {
    const id = setInterval(() => setMs(msToMidnight()), 30000);
    return () => clearInterval(id);
  }, []);
  return ms;
}

export default function Home() {
  const { db, me, t, n, b } = useApp();
  const [cat, setCat] = useState<"all" | "knowledge" | "skill">("all");
  const left = useCountdown();
  const daily = dailyChallenge();
  const dailyDone = dailyDoneBy(db, me.id, daily.date);
  const myPlays = db.plays.filter((p) => p.userId === me.id).sort((a, b2) => b2.createdAt - a.createdAt);
  const weekly = board(db, "overall", "week");
  const myRank = weekly.findIndex((r) => r.userId === me.id);
  const badges = unlockedAchievements(db, me.id).size;
  const games = GAMES.filter((g) => cat === "all" || g.cat === cat);
  const userName = (id: string) => db.users.find((u) => u.id === id);

  return (
    <div className="space-y-8">
      {/* Player strip */}
      <section className="card relative overflow-hidden p-4 sm:p-5">
        <div className="pointer-events-none absolute -end-10 -top-16 h-48 w-48 rounded-full bg-brand/15 blur-3xl" />
        <div className="flex items-center gap-4">
          <Avatar value={me.avatar} size={52} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold">
              {t("hello")} {me.isGuest ? t("guestName") : me.displayName}
            </h1>
            <p className="text-sm leading-6 text-muted">{t("homeLead")}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-surface-2 p-2.5">
            <dt className="text-[11px] text-muted">{t("pointsLong")}</dt>
            <dd className="num text-lg font-bold">{n(totalPoints(db, me.id))}</dd>
          </div>
          <div className="rounded-xl bg-surface-2 p-2.5">
            <dt className="text-[11px] text-muted">
              {t("rank")} · {t("periodWeek")}
            </dt>
            <dd className="num text-lg font-bold">{myRank >= 0 ? n(myRank + 1) : "—"}</dd>
          </div>
          <div className="rounded-xl bg-surface-2 p-2.5">
            <dt className="text-[11px] text-muted">{t("badges")}</dt>
            <dd className="num text-lg font-bold">{n(badges)}</dd>
          </div>
        </dl>
        {me.isGuest && (
          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-line bg-surface-2 p-3 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm leading-6 text-muted">{t("guestNotice")}</p>
            <Link href="/login?mode=register" className="btn btn-primary btn-sm shrink-0">
              {t("register")}
            </Link>
          </div>
        )}
      </section>

      {/* Daily challenge */}
      <section aria-labelledby="daily-h">
        <Link
          href={dailyDone ? `/play/${daily.game}` : `/play/${daily.game}?daily=1`}
          className="group card relative flex flex-wrap items-center gap-4 overflow-hidden border-brand/40 bg-gradient-to-l from-brand/20 to-surface p-4 sm:flex-nowrap sm:p-5"
        >
          <div className="h-16 w-24 shrink-0 sm:h-20 sm:w-36">
            <GameArt id={daily.game} className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1 basis-48">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="daily-h" className="section-title text-base">
                {t("dailyChallenge")}
              </h2>
              <span className="chip !border-brand/50 !text-ink">
                {t(gameMeta(daily.game).name)} · {t(`lvl${daily.level}` as "lvl1")}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">{t("dailyDesc")}</p>
            <p className="mt-1 text-xs text-faint">
              <Icon name="clock" size={13} className="inline -mt-0.5" /> {t("resetsIn")} <span className="num">{fmtDuration(left, (v) => n(v, { minimumIntegerDigits: 2 }))}</span>
            </p>
          </div>
          {dailyDone ? (
            <span className="chip w-full shrink-0 justify-center !border-ok/50 !py-2 !text-green-300 sm:w-auto">
              <Icon name="check" size={14} />
              {t("dailyDone")}
            </span>
          ) : (
            <span className="btn btn-primary btn-sm w-full shrink-0 pulse-ring sm:w-auto">{t("dailyPlay")}</span>
          )}
        </Link>
      </section>

      {/* Games */}
      <section aria-labelledby="games-h" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="games-h" className="section-title text-xl">
            {t("games")}
          </h2>
          <div className="flex gap-1" role="group" aria-label={t("category")}>
            {(["all", "knowledge", "skill"] as const).map((c) => (
              <button key={c} className={`btn btn-sm ${cat === c ? "btn-primary" : "btn-ghost"}`} aria-pressed={cat === c} onClick={() => setCat(c)}>
                {t(c === "all" ? "catAll" : c === "knowledge" ? "catKnowledge" : "catSkill")}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {games.map((g) => {
            const pb = personalBest(db, me.id, g.id);
            return (
              <Link key={g.id} href={`/play/${g.id}`} className="group card flex flex-col overflow-hidden transition hover:border-line-strong hover:bg-surface-2">
                <div className="relative flex h-28 items-center justify-center bg-gradient-to-b from-surface-3 to-surface px-3 sm:h-36">
                  <GameArt id={g.id} className="h-full w-full max-w-[260px] py-2" />
                  <div className="absolute start-2 top-2 flex gap-1">
                    <span className={`chip !text-[10px] ${g.phase === 1 ? "!border-brand/50 !text-red-200" : ""}`}>{t(g.phase === 1 ? "phase1" : "phase2")}</span>
                    {g.isNew && <span className="chip !border-gold/50 !text-[10px] !text-gold">{t("newBadge")}</span>}
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <h3 className="font-bold leading-6">{t(g.name)}</h3>
                  <p className="line-clamp-2 text-xs leading-5 text-muted">{t(g.desc)}</p>
                  <div className="mt-auto flex items-center justify-between pt-2 text-xs">
                    <span className="text-faint">
                      {t("yourBest")}:{" "}
                      <span className="num text-ink">{pb === null ? "—" : g.lowerIsBetter ? `${n(pb)} ${t("r_ms")}` : n(pb)}</span>
                    </span>
                    <Icon name="chevron" size={16} className="text-muted transition group-hover:text-ink rtl:rotate-180" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Recently played */}
        <section aria-labelledby="recent-h" className="space-y-3">
          <h2 id="recent-h" className="section-title text-lg">
            {t("recentlyPlayed")}
          </h2>
          {myPlays.length === 0 ? (
            <Empty icon="flag" text={t("noRecent")} action={<Link href="/play/reaction" className="btn btn-primary btn-sm">{t("g_reaction")}</Link>} />
          ) : (
            <ul className="card divide-y divide-line">
              {myPlays.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link href={`/play/${p.game}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                    <div className="h-9 w-14 shrink-0">
                      <GameArt id={p.game} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{t(gameMeta(p.game).name)}</div>
                      <div className="text-xs text-faint">{timeAgo(p.createdAt, t, n)}</div>
                    </div>
                    <PlaySummary play={p} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Top this week */}
        <section aria-labelledby="top-h" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="top-h" className="section-title text-lg">
              {t("topThisWeek")}
            </h2>
            <Link href="/leaderboard" className="text-sm font-semibold text-brand-hi hover:underline">
              {t("seeAll")}
            </Link>
          </div>
          <ol className="card divide-y divide-line">
            {weekly.slice(0, 5).map((r, i) => {
              const u = userName(r.userId);
              return (
                <li key={r.userId} className={`flex items-center gap-3 px-4 py-2.5 ${r.userId === me.id ? "bg-brand/10" : ""}`}>
                  <span className={`num w-6 text-center font-bold ${i === 0 ? "text-gold" : "text-muted"}`}>{n(i + 1)}</span>
                  <Avatar value={u?.avatar ?? "helmet-red"} size={30} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{u?.displayName}</span>
                  <span className="num text-sm">{n(r.value)}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {/* New games */}
      <section aria-labelledby="new-h" className="space-y-3">
        <h2 id="new-h" className="section-title text-lg">
          {t("newGames")}
        </h2>
        <div className="scroll-x -mx-4 flex gap-3 px-4">
          {GAMES.filter((g) => g.isNew).map((g) => (
            <Link key={g.id} href={`/play/${g.id}`} className="card flex w-64 shrink-0 items-center gap-3 p-3 hover:bg-surface-2">
              <div className="h-14 w-20 shrink-0">
                <GameArt id={g.id} className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <div className="font-bold">{t(g.name)}</div>
                <div className="text-xs text-muted">{t("phase2")}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <p className="text-center text-xs text-faint">{b({ fa: "نسخه‌ی نمایشی برای ارزیابی پیشنهاد — همه‌ی نام‌ها و امتیازها نمونه هستند.", en: "Bid demonstration — all names and scores are sample data." })}</p>
    </div>
  );
}
