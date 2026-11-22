"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { Avatar, Empty, Seg } from "@/components/ui";
import { board, GAMES, gameMeta, type Period } from "@/lib/games";
import type { GameId } from "@/lib/types";

export default function LeaderboardPage() {
  const { db, me, t, n } = useApp();
  const [game, setGame] = useState<GameId | "overall">("overall");
  const [period, setPeriod] = useState<Period>("week");
  const rows = board(db, game, period);
  const top = rows.slice(0, 50);
  const myIdx = rows.findIndex((r) => r.userId === me.id);
  const lower = game !== "overall" && gameMeta(game).lowerIsBetter;
  const user = (id: string) => db.users.find((u) => u.id === id);
  const unit = game === "overall" ? t("points") : lower ? t("r_ms") : t("points");

  const renderRow = (r: (typeof rows)[number], i: number) => {
    const u = user(r.userId);
    const mine = r.userId === me.id;
    return (
      <li key={r.userId} className={`flex items-center gap-3 px-4 py-3 ${mine ? "bg-brand/10" : ""}`} aria-current={mine ? "true" : undefined}>
        <span className={`num flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${i === 0 ? "bg-gold/20 text-gold" : i === 1 ? "bg-white/10 text-gray-200" : i === 2 ? "bg-orange-500/15 text-orange-300" : "text-muted"}`}>
          {n(i + 1)}
        </span>
        <Avatar value={u?.avatar ?? "helmet-red"} size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">
            {u?.displayName} {mine && <span className="chip ms-1 !py-0 !text-[10px]">{t("you")}</span>}
          </div>
          <div className="truncate text-xs text-faint" dir="ltr">
            @{u?.username} · {n(r.plays)} {t("plays")}
          </div>
        </div>
        <div className="text-end">
          <div className="num text-lg font-bold">{n(r.value)}</div>
          <div className="text-[11px] text-faint">{unit}</div>
        </div>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="section-title text-2xl">{t("boardTitle")}</h1>
      <div className="scroll-x -mx-4 flex gap-2 px-4" role="tablist" aria-label={t("game")}>
        {[{ id: "overall" as const, name: "overall" as const }, ...GAMES.map((g) => ({ id: g.id, name: g.name }))].map((g) => (
          <button key={g.id} role="tab" aria-selected={game === g.id} className={`btn btn-sm shrink-0 ${game === g.id ? "btn-primary" : "btn-ghost"}`} onClick={() => setGame(g.id)}>
            {t(g.name)}
          </button>
        ))}
      </div>
      <Seg
        label={t("when")}
        value={period}
        onChange={setPeriod}
        options={[
          { value: "day", label: t("periodDay") },
          { value: "week", label: t("periodWeek") },
          { value: "all", label: t("periodAll") },
        ]}
      />
      {top.length === 0 ? (
        <Empty icon="trophy" text={t("emptyBoard")} action={game !== "overall" ? <Link href={`/play/${game}`} className="btn btn-primary btn-sm">{t("play")}</Link> : undefined} />
      ) : (
        <ol className="card divide-y divide-line overflow-hidden">
          {top.map((r, i) => (
            renderRow(r, i)
          ))}
        </ol>
      )}
      {myIdx >= 50 && (
        <ol className="card overflow-hidden" start={myIdx + 1}>
          {renderRow(rows[myIdx], myIdx)}
        </ol>
      )}
      {me.isGuest && (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 text-sm">
          <span className="flex-1 leading-6 text-muted">{t("guestSaveCta")}</span>
          <Link href="/login?mode=register" className="btn btn-primary btn-sm">
            {t("register")}
          </Link>
        </div>
      )}
      <p className="flex items-start gap-2 text-xs leading-5 text-faint">
        <Icon name="shield" size={14} className="mt-0.5 shrink-0" />
        {t("boardRules")}
      </p>
    </div>
  );
}
