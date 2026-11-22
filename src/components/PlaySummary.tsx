"use client";

import type { Play } from "@/lib/types";
import { useApp } from "./AppProvider";

export function PlaySummary({ play: p, compact }: { play: Play; compact?: boolean }) {
  const { t, n } = useApp();
  let main: string;
  if (p.game === "reaction") main = p.detail.jumpStart ? t("r_jump") : `${n(p.metric)} ${t("r_ms")}`;
  else if (p.game === "gearshift") main = `${n(Number(p.detail.time), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}s`;
  else main = `${n(Number(p.detail.correct))}/${n(Number(p.detail.total))}`;
  return (
    <span className="flex flex-col items-end text-end">
      <span className={`num text-sm font-bold ${p.detail.jumpStart ? "text-red-300" : ""}`}>{main}</span>
      {!compact && <span className="num text-[11px] text-faint">+{n(p.points)} {t("points")}</span>}
    </span>
  );
}
