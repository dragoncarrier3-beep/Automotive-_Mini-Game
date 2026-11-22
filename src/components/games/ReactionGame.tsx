"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { personalBest, reactionPoints, unlockedAchievements } from "@/lib/games";
import { sfx } from "@/lib/sfx";
import { getDB, recordPlay, setPlayVerification } from "@/lib/store";
import type { Play } from "@/lib/types";
import { startServerSession, verifyPlay } from "@/lib/verify";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { ResultsPanel } from "./ResultsPanel";

type Phase = "idle" | "lighting" | "go" | "result" | "jump" | "tooFast";

function randomHold(): number {
  // 0.5 s – 3.0 s, unpredictable (crypto) so it can't be learned.
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return 500 + (buf[0] / 0xffffffff) * 2500;
}

export function ReactionGame({ target }: { target: number | null }) {
  const { db, me, t, n } = useApp();
  const [phase, setPhase] = useState<Phase>("idle");
  const [ms, setMs] = useState<number | null>(null);
  const [session, setSession] = useState<number[]>([]);
  const [jumps, setJumps] = useState(0);
  const [result, setResult] = useState<{ play: Play; isPB: boolean; newBadges: string[] } | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const lamps = useRef<(HTMLSpanElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const lightsOutAt = useRef(0);
  const lightsOutFallback = useRef(0);
  const token = useRef<Promise<string | null> | null>(null);
  const sound = db.settings.sound;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const clearTimers = () => {
    timers.current.forEach((id) => clearTimeout(id));
    timers.current = [];
  };
  const setLamps = (count: number) => lamps.current.forEach((el, i) => el?.classList.toggle("on", Math.floor(i / 2) < count));

  useEffect(() => clearTimers, []);

  const begin = useCallback(() => {
    clearTimers();
    setLamps(0);
    setMs(null);
    setResult(null);
    lightsOutAt.current = 0;
    token.current = startServerSession("reaction");
    go("lighting");
    for (let i = 1; i <= 5; i++) {
      timers.current.push(
        window.setTimeout(() => {
          setLamps(i);
          if (sound) sfx.lamp();
        }, i * 1000),
      );
    }
    timers.current.push(
      window.setTimeout(() => {
        // Turn lights off inside a frame callback, then take the NEXT frame's
        // timestamp as the moment the change reached the screen.
        requestAnimationFrame(() => {
          setLamps(0);
          lightsOutFallback.current = performance.now();
          phaseRef.current = "go";
          requestAnimationFrame((ts) => {
            lightsOutAt.current = ts;
          });
          setPhase("go");
        });
      }, 5000 + randomHold()),
    );
  }, [sound]);

  const press = useCallback(
    (timeStamp: number) => {
      const p = phaseRef.current;
      if (p === "idle" || p === "result" || p === "jump" || p === "tooFast") {
        begin();
        return;
      }
      if (p === "lighting") {
        clearTimers();
        setLamps(0);
        go("jump");
        setJumps((j) => j + 1);
        if (sound) sfx.wrong();
        const play = recordPlay({ game: "reaction", level: 1, points: 0, metric: 0, detail: { jumpStart: true, ms: 0 }, verified: "unverified" });
        setPlayVerification(play.id, "unverified", "jump-start");
        return;
      }
      if (p === "go") {
        const base = lightsOutAt.current || lightsOutFallback.current;
        const reaction = Math.round(timeStamp - base);
        setMs(reaction);
        if (reaction < 100) {
          go("tooFast");
          return;
        }
        go("result");
        if (sound) sfx.go();
        const before = getDB();
        const prev = personalBest(before, me.id, "reaction");
        const badgesBefore = unlockedAchievements(before, me.id);
        const play = recordPlay({ game: "reaction", level: 1, points: reactionPoints(reaction), metric: reaction, detail: { ms: reaction }, verified: "unverified" });
        const newBadges = [...unlockedAchievements(getDB(), me.id)].filter((x) => !badgesBefore.has(x));
        setSession((s) => [...s, reaction].slice(-10));
        setResult({ play, isPB: prev === null || reaction < prev, newBadges });
        void verifyPlay(play, token.current);
      }
    },
    [begin, me.id, sound],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.key === " ") {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "BUTTON" || tag === "A" || tag === "INPUT") return;
        e.preventDefault();
        press(e.timeStamp);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const pb = personalBest(db, me.id, "reaction");
  const best = session.length ? Math.min(...session) : null;
  const avg = session.length ? Math.round(session.reduce((a, b) => a + b, 0) / session.length) : null;

  const message =
    phase === "idle"
      ? t("r_tapToStart")
      : phase === "lighting"
        ? t("r_wait")
        : phase === "go"
          ? t("r_go")
          : phase === "jump"
            ? t("r_jump")
            : phase === "tooFast"
              ? t("r_tooFast")
              : null;

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label={message ?? t("r_again")}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          press(e.timeStamp);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") press(e.timeStamp);
        }}
        className={`relative flex min-h-[340px] cursor-pointer select-none [touch-action:manipulation] flex-col items-center justify-center gap-6 overflow-hidden rounded-3xl border p-5 transition-colors ${
          phase === "jump" ? "border-bad bg-[#200808]" : phase === "result" ? "border-ok/50 bg-[#07170d]" : "border-line bg-surface"
        }`}
        style={{ WebkitTouchCallout: "none" }}
      >
        {/* Gantry */}
        <div className="w-full max-w-sm rounded-2xl border-4 border-[#050607] bg-[#0b0c0f] p-3 shadow-[0_20px_40px_-10px_rgba(0,0,0,.8)]" aria-hidden="true">
          <div className="grid grid-cols-5 gap-2.5">
            {[0, 1, 2, 3, 4].map((c) => (
              <div key={c} className="flex flex-col gap-2 rounded-lg bg-[#16181d] p-1.5">
                {[0, 1].map((r) => (
                  <span key={r} ref={(el) => void (lamps.current[c * 2 + r] = el)} className="lamp" />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="text-center" aria-live="assertive">
          {phase === "result" && ms !== null ? (
            <>
              <div className="num text-6xl font-bold text-white">{n(ms)}</div>
              <div className="text-sm font-semibold text-muted">{t("r_ms")}</div>
              <div className="mt-2 text-xs text-faint">{t("r_again")}</div>
            </>
          ) : (
            <>
              <div className={`text-2xl font-bold ${phase === "go" ? "text-white" : phase === "jump" ? "text-red-300" : ""}`}>{message}</div>
              {phase === "jump" && <div className="mt-1 text-sm text-red-200/80">{t("r_jumpD")}</div>}
              {(phase === "jump" || phase === "tooFast") && <div className="mt-2 text-xs text-faint">{t("r_again")}</div>}
              {phase === "idle" && <div className="mt-2 text-xs text-faint">{t("r_keys")}</div>}
            </>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-4 gap-2 text-center">
        {[
          { l: t("personalBest"), v: pb !== null ? n(pb) : "—" },
          { l: `${t("r_best")} · ${t("r_session")}`, v: best !== null ? n(best) : "—" },
          { l: t("r_avg"), v: avg !== null ? n(avg) : "—" },
          { l: t("r_falseStarts"), v: n(jumps) },
        ].map((s) => (
          <div key={s.l} className="rounded-xl border border-line bg-surface p-2">
            <dt className="text-[10px] leading-4 text-muted">{s.l}</dt>
            <dd className="num font-bold">{s.v}</dd>
          </div>
        ))}
      </dl>

      {result && phase === "result" && (
        <ResultsPanel
          play={result.play}
          isPB={result.isPB}
          newBadges={result.newBadges}
          target={target}
          onAgain={begin}
          headline={
            <div className="num text-4xl font-bold">
              {n(result.play.metric)} <span className="text-base text-muted">{t("r_ms")}</span>
            </div>
          }
          stats={[
            { label: t("points"), value: `+${n(result.play.points)}` },
            { label: t("r_best"), value: best !== null ? n(best) : "—" },
            { label: t("r_avg"), value: avg !== null ? n(avg) : "—" },
          ]}
        />
      )}

      <p className="flex gap-2 text-xs leading-5 text-faint">
        <Icon name="info" size={14} className="mt-0.5 shrink-0" />
        {t("r_note")}
      </p>
    </div>
  );
}
