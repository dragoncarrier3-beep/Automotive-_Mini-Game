"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ACHIEVEMENTS, board, gameMeta } from "@/lib/games";
import type { Play } from "@/lib/types";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { useFeedback } from "../ui";

export function VerifyBadge({ play }: { play: Play }) {
  const { t, db } = useApp();
  const live = db.plays.find((p) => p.id === play.id) ?? play;
  const map = {
    server: { cls: "border-ok/40 text-green-300", text: t("verifiedServer"), icon: "shield" },
    seed: { cls: "border-line text-muted", text: t("sampleTag"), icon: "info" },
    unverified: { cls: "border-amber-400/40 text-amber-200", text: t("verifiedOffline"), icon: "wifiOff" },
    rejected: { cls: "border-bad/50 text-red-300", text: t("verifiedRejected"), icon: "x" },
  } as const;
  const pending = live.verified === "unverified" && !live.verifyNote;
  const m = pending ? { cls: "border-line text-muted", text: t("verifying"), icon: "clock" } : map[live.verified];
  return (
    <span className={`chip ${m.cls}`} title={live.verifyNote}>
      <Icon name={m.icon} size={13} />
      {m.text}
    </span>
  );
}

export function ResultsPanel({
  play,
  headline,
  stats,
  isPB,
  newBadges,
  onAgain,
  target,
}: {
  play: Play;
  headline: ReactNode;
  stats: { label: string; value: ReactNode }[];
  isPB: boolean;
  newBadges: string[];
  onAgain: () => void;
  target: number | null;
}) {
  const { t, me, db, n, b } = useApp();
  const { toast } = useFeedback();
  const [copied, setCopied] = useState(false);
  const meta = gameMeta(play.game);
  const gameName = t(meta.name);
  const scoreText = meta.lowerIsBetter ? String(play.metric) : String(play.points);
  const text = meta.lowerIsBetter ? t("shareTextMs", { score: play.metric }) : t("shareText", { score: play.points, game: gameName });
  const live = db.plays.find((p) => p.id === play.id) ?? play;
  const dayBoard = board(db, play.game, "day");
  const rank = dayBoard.findIndex((r) => r.userId === me.id);
  const beat = target !== null && (meta.lowerIsBetter ? play.metric < target : play.points > target);

  const challengeUrl = () => {
    const u = new URL(`/challenge`, window.location.origin);
    u.searchParams.set("g", play.game);
    u.searchParams.set("s", scoreText);
    u.searchParams.set("by", me.isGuest ? t("guestName") : me.displayName);
    return u.toString();
  };

  const share = async () => {
    const url = challengeUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: t("appName"), text, url });
        return;
      } catch {
        /* cancelled — fall through to copy */
      }
    }
    await copy(`${text}\n${url}`);
  };
  const copy = async (s: string) => {
    try {
      await navigator.clipboard.writeText(s);
      setCopied(true);
      toast(t("copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(s, "info");
    }
  };

  return (
    <div className="pop-in space-y-4">
      <div className="card relative overflow-hidden p-5 text-center">
        <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-48 rounded-full bg-brand/25 blur-3xl" />
        <div className="text-sm font-semibold text-muted">{t("results")}</div>
        <div className="mt-1">{headline}</div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {isPB && (
            <span className="chip !border-gold/50 !text-gold">
              <Icon name="star" size={13} />
              {t("newPB")}
            </span>
          )}
          <VerifyBadge play={play} />
          {beat && (
            <span className="chip !border-ok/50 !text-green-300">
              <Icon name="flag" size={13} />
              {t("challengeBeat")}
            </span>
          )}
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-surface-2 p-2.5">
              <dt className="text-[11px] text-muted">{s.label}</dt>
              <dd className="num text-base font-bold">{s.value}</dd>
            </div>
          ))}
        </dl>
        {!me.isGuest && live.verified === "server" && rank >= 0 && (
          <p className="mt-3 text-sm text-muted">
            {t("rankNow")}: <b className="num text-ink">{n(rank + 1)}</b>
          </p>
        )}
      </div>

      {newBadges.length > 0 && (
        <div className="card p-4">
          <h3 className="mb-2 text-sm font-bold">{t("achievementsUnlocked")}</h3>
          <ul className="flex flex-wrap gap-2">
            {newBadges.map((id) => {
              const a = ACHIEVEMENTS.find((x) => x.id === id)!;
              return (
                <li key={id} className="chip !border-gold/50 !py-1.5 !text-gold">
                  <Icon name={a.icon} size={14} /> {b(a.name)}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {me.isGuest && (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm">
          <span className="flex-1 leading-6 text-muted">{t("guestSaveCta")}</span>
          <Link href="/login?mode=register" className="btn btn-primary btn-sm">
            {t("register")}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-primary col-span-2 min-h-12 text-base" onClick={onAgain}>
          <Icon name="refresh" size={18} /> {t("playAgain")}
        </button>
        <button className="btn btn-ghost" onClick={share}>
          <Icon name="share" size={18} /> {t("share")}
        </button>
        <button className="btn btn-ghost" onClick={() => copy(challengeUrl())}>
          <Icon name={copied ? "check" : "link"} size={18} /> {t("challengeFriend")}
        </button>
        <Link href="/leaderboard" className="btn btn-ghost">
          <Icon name="trophy" size={18} /> {t("navBoard")}
        </Link>
        <Link href="/" className="btn btn-ghost">
          <Icon name="home" size={18} /> {t("navHome")}
        </Link>
      </div>
    </div>
  );
}
