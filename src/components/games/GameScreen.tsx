"use client";

import Link from "next/link";
import { useState } from "react";
import { gameMeta } from "@/lib/games";
import type { GameId } from "@/lib/types";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { ChoiceGame } from "./ChoiceGame";
import { GearShiftGame } from "./GearShiftGame";
import { ReactionGame } from "./ReactionGame";

function readParams() {
  const sp = new URLSearchParams(window.location.search);
  const target = Number(sp.get("target"));
  return { daily: sp.get("daily") === "1", target: Number.isFinite(target) && target > 0 ? target : null, by: sp.get("by")?.slice(0, 32) ?? null };
}

export function GameScreen({ game }: { game: GameId }) {
  const { t } = useApp();
  const meta = gameMeta(game);
  // Rendered only after the client data layer loads, so window is available.
  const [params] = useState(readParams);

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-3 flex items-center gap-2">
        <Link href="/" className="btn btn-ghost btn-sm !px-2.5" aria-label={t("back")}>
          <Icon name="back" className="rtl:rotate-180" />
        </Link>
        <h1 className="section-title truncate text-lg">{t(meta.name)}</h1>
        <span className="chip ms-auto">{t(meta.phase === 1 ? "phase1" : "phase2")}</span>
      </div>
      {params.target !== null && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-sm">
          <Icon name="flag" size={16} className="text-gold" />
          <span>
            {t("challengeTarget")}: <b className="num">{params.target}</b>
            {meta.lowerIsBetter ? ` ${t("r_ms")}` : ""} {params.by ? `· ${params.by}` : ""}
          </span>
        </div>
      )}
      {meta.kind === "choice" && <ChoiceGame game={game as "car"} daily={params.daily} target={params.target} />}
      {meta.kind === "reaction" && <ReactionGame target={params.target} />}
      {meta.kind === "gearshift" && <GearShiftGame target={params.target} />}
    </div>
  );
}
