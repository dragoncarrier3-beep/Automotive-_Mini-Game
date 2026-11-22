"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { personalBest, unlockedAchievements } from "@/lib/games";
import { DISTANCE, gearScore, initialSim, LIMITER, MAX_RPM, RATIOS, shift, step, WINDOW, type ShiftQuality, type SimState } from "@/lib/gearPhysics";
import { audioCtx, sfx } from "@/lib/sfx";
import { getDB, recordPlay } from "@/lib/store";
import type { Level, Play } from "@/lib/types";
import { startServerSession, verifyPlay } from "@/lib/verify";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { ResultsPanel } from "./ResultsPanel";

const START_A = (150 * Math.PI) / 180;
const SWEEP = (240 * Math.PI) / 180;
const angle = (rpm: number) => START_A + (Math.min(rpm, MAX_RPM) / MAX_RPM) * SWEEP;

function drawTach(cv: HTMLCanvasElement, s: SimState, level: Level, flash: boolean) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext("2d");
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.direction = "ltr";
  c.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.53;
  const R = Math.min(w * 0.42, h * 0.46);

  // Face
  const g = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.1);
  g.addColorStop(0, "#1a1d24");
  g.addColorStop(1, "#08090b");
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#2a2f39";
  c.lineWidth = 2;
  c.stroke();

  const arc = (from: number, to: number, color: string, width: number, rr = R * 0.9) => {
    c.beginPath();
    c.arc(cx, cy, rr, angle(from), angle(to));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  arc(0, MAX_RPM, "#20242c", R * 0.07);
  if (level < 3) arc(WINDOW[level][0], WINDOW[level][1], "#22c55e", R * 0.07);
  arc(LIMITER, MAX_RPM, "#e10600", R * 0.07);

  // Ticks
  for (let r = 0; r <= MAX_RPM; r += 250) {
    const a = angle(r);
    const major = r % 1000 === 0;
    const half = r % 500 === 0;
    const r1 = R * (major ? 0.72 : half ? 0.77 : 0.8);
    const r2 = R * 0.84;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    c.strokeStyle = r >= LIMITER ? "#ff4d4d" : major ? "#e8eaee" : "#6b7280";
    c.lineWidth = major ? 3 : 1.5;
    c.stroke();
    if (major) {
      c.fillStyle = r >= LIMITER ? "#ff4d4d" : "#e8eaee";
      c.font = `700 ${Math.round(R * 0.11)}px var(--font-chakra), sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(r / 1000), cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6);
    }
  }
  c.fillStyle = "#6b7280";
  c.font = `500 ${Math.round(R * 0.07)}px var(--font-chakra), sans-serif`;
  c.fillText("RPM ×1000", cx, cy - R * 0.3);

  // Gear + speed
  c.fillStyle = s.shiftLeft > 0 ? "#9ba2ae" : "#ffffff";
  c.font = `700 ${Math.round(R * 0.36)}px var(--font-chakra), sans-serif`;
  c.fillText(s.shiftLeft > 0 ? "N" : String(s.gear + 1), cx, cy + R * 0.42);
  c.fillStyle = "#cfd3da";
  c.font = `700 ${Math.round(R * 0.12)}px var(--font-chakra), sans-serif`;
  c.fillText(`${Math.round(s.v * 3.6)} km/h`, cx, cy + R * 0.72);

  // Needle
  const a = angle(s.rpm);
  c.save();
  c.shadowColor = flash ? "#ff2a2a" : "rgba(255,59,48,.7)";
  c.shadowBlur = flash ? 24 : 12;
  c.beginPath();
  c.moveTo(cx - Math.cos(a) * R * 0.12, cy - Math.sin(a) * R * 0.12);
  c.lineTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86);
  c.strokeStyle = "#ff3b30";
  c.lineWidth = 4;
  c.lineCap = "round";
  c.stroke();
  c.restore();
  c.beginPath();
  c.arc(cx, cy, R * 0.06, 0, Math.PI * 2);
  c.fillStyle = "#e8eaee";
  c.fill();
}

type Engine = { osc: OscillatorNode; sub: OscillatorNode; gain: GainNode; ctx: AudioContext };

export function GearShiftGame({ target }: { target: number | null }) {
  const { db, me, t, n } = useApp();
  const [level, setLevel] = useState<Level>(1);
  const [phase, setPhase] = useState<"setup" | "countdown" | "run" | "done">("setup");
  const [count, setCount] = useState(0);
  const [hud, setHud] = useState({ x: 0, t: 0, rpm: 0, gear: 0 });
  const [log, setLog] = useState<ShiftQuality[]>([]);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{ play: Play; isPB: boolean; newBadges: string[]; top: number } | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const sim = useRef<SimState>(initialSim());
  const raf = useRef(0);
  const timers = useRef<number[]>([]);
  const engine = useRef<Engine | null>(null);
  const token = useRef<Promise<string | null> | null>(null);
  const logRef = useRef<ShiftQuality[]>([]);
  const levelRef = useRef<Level>(1);
  const sound = db.settings.sound;

  const stopEngine = () => {
    const e = engine.current;
    if (e) {
      try {
        e.gain.gain.setTargetAtTime(0, e.ctx.currentTime, 0.05);
        e.osc.stop(e.ctx.currentTime + 0.3);
        e.sub.stop(e.ctx.currentTime + 0.3);
      } catch {
        /* already stopped */
      }
      engine.current = null;
    }
  };
  const startEngine = () => {
    if (!sound) return;
    const ctx = audioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    osc.type = "sawtooth";
    sub.type = "square";
    lp.type = "lowpass";
    lp.frequency.value = 900;
    gain.gain.value = 0.035;
    osc.connect(lp);
    sub.connect(lp);
    lp.connect(gain).connect(ctx.destination);
    osc.start();
    sub.start();
    engine.current = { osc, sub, gain, ctx };
  };

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    timers.current.forEach((x) => clearTimeout(x));
    timers.current = [];
    stopEngine();
  }, []);
  useEffect(() => cleanup, [cleanup]);

  // Draw idle dial
  useEffect(() => {
    if ((phase === "countdown" || phase === "setup") && cv.current) drawTach(cv.current, sim.current, level, false);
  }, [phase, level]);

  const finish = useCallback(() => {
    cleanup();
    const s = sim.current;
    const q = logRef.current;
    const perfect = q.filter((x) => x === "perfect").length;
    const good = q.filter((x) => x === "good").length;
    const time = +s.t.toFixed(2);
    const lvl = levelRef.current;
    const points = gearScore(time, perfect, good, q.length, lvl);
    const before = getDB();
    const prev = personalBest(before, me.id, "gearshift");
    const badgesBefore = unlockedAchievements(before, me.id);
    const play = recordPlay({ game: "gearshift", level: lvl, points, metric: points, detail: { time, perfect, good, shifts: q.length }, verified: "unverified" });
    const newBadges = [...unlockedAchievements(getDB(), me.id)].filter((x) => !badgesBefore.has(x));
    setResult({ play, isPB: prev === null || points > prev, newBadges, top: Math.round(s.topSpeed) });
    setPhase("done");
    void verifyPlay(play, token.current);
  }, [cleanup, me.id]);

  const loop = useCallback(() => {
    let last = performance.now();
    let hudTick = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = sim.current;
      const steps = Math.max(1, Math.round(dt * 240));
      for (let i = 0; i < steps; i++) step(s, dt / steps);
      const onLimiter = s.rpm >= LIMITER - 30 && s.shiftLeft <= 0;
      // Needle bounce on the limiter
      const shown = { ...s, rpm: onLimiter ? s.rpm - Math.random() * 250 : s.rpm };
      if (cv.current) drawTach(cv.current, shown, levelRef.current, onLimiter);
      const e = engine.current;
      if (e) {
        const f = Math.max(30, (shown.rpm / 60) * 2);
        e.osc.frequency.setTargetAtTime(f, e.ctx.currentTime, 0.02);
        e.sub.frequency.setTargetAtTime(f / 2, e.ctx.currentTime, 0.02);
      }
      hudTick += dt;
      if (hudTick > 0.05 || s.done) {
        hudTick = 0;
        setHud({ x: s.x, t: s.t, rpm: s.rpm, gear: s.gear });
        if (onLimiter) setFlashMsg("limiter");
      }
      if (s.done) finish();
      else raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [finish]);

  const begin = () => {
    cleanup();
    sim.current = initialSim();
    logRef.current = [];
    levelRef.current = level;
    setLog([]);
    setResult(null);
    setFlashMsg(null);
    setHud({ x: 0, t: 0, rpm: 0, gear: 0 });
    token.current = startServerSession("gearshift");
    setPhase("countdown");
    setCount(0);
    [1, 2, 3].forEach((i) =>
      timers.current.push(
        window.setTimeout(() => {
          setCount(i);
          if (sound) sfx.lamp();
        }, i * 800),
      ),
    );
    timers.current.push(
      window.setTimeout(() => {
        setCount(4);
        if (sound) sfx.go();
        startEngine();
        setPhase("run");
        loop();
      }, 3200),
    );
  };

  const doShift = useCallback(() => {
    if (phase !== "run") return;
    const q = shift(sim.current, levelRef.current);
    if (!q) return;
    if (sound) sfx.shift();
    logRef.current = [...logRef.current, q];
    setLog(logRef.current);
    setFlashMsg(q);
  }, [phase, sound]);

  useEffect(() => {
    if (phase !== "run") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.key === "ArrowUp") {
        e.preventDefault();
        doShift();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, doShift]);

  const label: Record<ShiftQuality | "limiter", string> = { perfect: t("gs_perfect"), good: t("gs_good"), early: t("gs_early"), late: t("gs_late"), limiter: t("gs_limiter") };
  const color: Record<ShiftQuality | "limiter", string> = { perfect: "text-green-300", good: "text-sky-300", early: "text-amber-300", late: "text-red-300", limiter: "text-red-300" };
  const [lo] = WINDOW[level];
  const ledLevel = phase === "run" ? Math.max(0, Math.min(10, Math.round(((hud.rpm - (lo - 2500)) / 2500) * 10))) : 0;
  const inWindow = phase === "run" && hud.rpm >= WINDOW[level][0] && hud.rpm <= WINDOW[level][1];

  if (phase === "setup") {
    const pb = personalBest(db, me.id, "gearshift");
    return (
      <div className="space-y-4">
        <div className="card overflow-hidden">
          <canvas ref={cv} dir="ltr" className="aspect-[16/10] w-full" aria-hidden="true" />
        </div>
        <p className="text-sm leading-6 text-muted">{t("gs_help")}</p>
        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="label">{t("chooseLevel")}</legend>
          {([1, 2, 3] as Level[]).map((l) => (
            <button key={l} className={`btn flex-col !gap-0 ${level === l ? "btn-primary" : "btn-ghost"}`} aria-pressed={level === l} onClick={() => setLevel(l)}>
              <span>{t(`lvl${l}` as "lvl1")}</span>
              <span className="text-[10px] font-normal opacity-80">×{n(l === 1 ? 1 : l === 2 ? 1.25 : 1.5)}</span>
            </button>
          ))}
        </fieldset>
        <button className="btn btn-primary min-h-14 w-full text-lg" onClick={begin}>
          <Icon name="play" /> {t("start")}
        </button>
        <p className="text-center text-xs text-faint">
          {t("personalBest")}: <span className="num">{pb === null ? "—" : n(pb)}</span> · {t("gs_keys")} · {t("gs_physics")}
        </p>
      </div>
    );
  }

  if (phase === "done" && result) {
    const perfect = log.filter((x) => x === "perfect").length;
    return (
      <ResultsPanel
        play={result.play}
        isPB={result.isPB}
        newBadges={result.newBadges}
        target={target}
        onAgain={() => setPhase("setup")}
        headline={
          <div>
            <div className="num text-5xl font-bold">
              {n(Number(result.play.detail.time), { minimumFractionDigits: 2 })}
              <span className="text-lg text-muted"> s</span>
            </div>
            <div className="text-sm text-muted">{t("gs_time")}</div>
          </div>
        }
        stats={[
          { label: t("score"), value: n(result.play.points) },
          { label: t("gs_perfect").replace("!", ""), value: `${n(perfect)}/${n(log.length)}` },
          { label: "Top", value: `${n(result.top)}` },
        ]}
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* Shift lights */}
      <div className="flex justify-center gap-1.5" dir="ltr" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className="h-3 w-6 rounded-full transition-colors duration-75"
            style={{ background: inWindow ? "#3b82f6" : i < ledLevel ? (i < 4 ? "#22c55e" : i < 8 ? "#ef4444" : "#a855f7") : "#1f232b", boxShadow: inWindow ? "0 0 10px #3b82f6" : undefined }}
          />
        ))}
      </div>
      <div className="card relative overflow-hidden">
        <canvas ref={cv} dir="ltr" className="aspect-[16/10] w-full" role="img" aria-label={`${Math.round(hud.rpm)} rpm, ${t("gs_gear")} ${hud.gear + 1}`} />
        {phase === "countdown" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <div className="flex gap-3">
              {[1, 2, 3].map((i) => (
                <span key={i} className={`lamp block w-12 ${count >= i && count < 4 ? "on" : ""}`} />
              ))}
            </div>
            <span className="sr-only" aria-live="assertive">
              {count < 4 ? t("gs_ready") : t("r_go")}
            </span>
          </div>
        )}
        {flashMsg && phase === "run" && (
          <div key={log.length + flashMsg} className={`pop-in absolute inset-x-0 top-3 text-center text-xl font-extrabold ${color[flashMsg as ShiftQuality]}`} aria-live="polite">
            {label[flashMsg as ShiftQuality]}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 text-sm">
        <span className="num w-16 font-bold">{n(hud.t, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}s</span>
        <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={DISTANCE} aria-valuenow={Math.round(hud.x)} aria-label="distance">
          <div className="h-full rounded-full bg-gradient-to-l from-brand to-brand-hi" style={{ width: `${(hud.x / DISTANCE) * 100}%` }} />
        </div>
        <span className="num w-14 text-end text-muted">{n(Math.round(hud.x))}m</span>
      </div>
      <div className="flex min-h-7 flex-wrap gap-1.5">
        {log.map((q, i) => (
          <span key={i} className={`chip ${color[q]}`}>
            {n(i + 1)}→{n(i + 2)} {label[q]}
          </span>
        ))}
      </div>
      <button
        className="btn btn-primary min-h-20 w-full text-2xl tracking-wide disabled:opacity-60"
        disabled={phase !== "run" || hud.gear >= RATIOS.length - 1}
        onPointerDown={(e) => {
          e.preventDefault();
          doShift();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") doShift();
        }}
      >
        {t("gs_shift")} ▲
      </button>
      <p className="text-center text-xs text-faint">{t("gs_keys")}</p>
    </div>
  );
}
