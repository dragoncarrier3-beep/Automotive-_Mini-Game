"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { GameArt } from "@/components/GameArt";
import { Icon } from "@/components/Icon";
import { Empty } from "@/components/ui";
import { GAME_IDS, gameMeta } from "@/lib/games";
import type { GameId } from "@/lib/types";

type Challenge = { game: GameId; score: number; by: string } | "invalid";

function readChallenge(): Challenge {
  const sp = new URLSearchParams(window.location.search);
  const g = sp.get("g") as GameId | null;
  const s = Number(sp.get("s"));
  const by = (sp.get("by") ?? "").slice(0, 32).trim() || "?";
  if (!g || !GAME_IDS.includes(g) || !Number.isFinite(s) || s <= 0 || s > 100000) return "invalid";
  return { game: g, score: Math.round(s), by };
}

export default function ChallengePage() {
  const { t, n } = useApp();
  const [c] = useState<Challenge>(readChallenge);

  if (c === "invalid")
    return (
      <div className="mx-auto max-w-md py-10">
        <Empty icon="link" text={t("challengeInvalid")} action={<Link href="/" className="btn btn-primary btn-sm">{t("goHome")}</Link>} />
      </div>
    );

  const meta = gameMeta(c.game);
  const scoreText = meta.lowerIsBetter ? `${n(c.score)} ${t("r_ms")}` : `${n(c.score)} ${t("points")}`;
  const href = `/play/${c.game}?target=${c.score}&by=${encodeURIComponent(c.by)}`;
  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <div className="card overflow-hidden text-center">
        <div className="flex h-40 items-center justify-center bg-gradient-to-b from-brand/25 to-surface p-4">
          <GameArt id={c.game} className="h-full w-full max-w-[260px]" />
        </div>
        <div className="space-y-3 p-5">
          <span className="chip !border-gold/50 !text-gold">
            <Icon name="flag" size={14} /> {t("challengeTitle")}
          </span>
          <p className="text-lg leading-8">{t("challengeBody", { name: c.by, game: t(meta.name), score: scoreText })}</p>
          <div className="num text-4xl font-bold">{scoreText}</div>
          <Link href={href} className="btn btn-primary min-h-12 w-full text-base">
            <Icon name="play" /> {t("acceptChallenge")}
          </Link>
        </div>
      </div>
      <p className="text-center text-xs text-faint">{t("appName")}</p>
    </div>
  );
}
