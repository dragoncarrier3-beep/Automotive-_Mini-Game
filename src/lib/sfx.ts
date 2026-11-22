"use client";

/** Tiny synthesized sound effects — no audio files to download. */
let ctx: AudioContext | null = null;

export function audioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.08, delay = 0) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = c.currentTime + delay;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  correct: () => {
    tone(660, 0.12, "triangle");
    tone(990, 0.18, "triangle", 0.08, 0.09);
  },
  wrong: () => tone(160, 0.3, "sawtooth", 0.05),
  lamp: () => tone(440, 0.09, "square", 0.04),
  go: () => tone(880, 0.12, "square", 0.05),
  tick: () => tone(1200, 0.03, "square", 0.02),
  shift: () => tone(240, 0.08, "sawtooth", 0.05),
};
