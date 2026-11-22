/**
 * Simplified longitudinal vehicle model for the Gear Shift Challenge (v1).
 * Not a simulator — tuned so that shifting just before the limiter is optimal,
 * early shifts bog the engine and late shifts lose time on the rev limiter.
 */
import type { Level } from "./types";

export const RATIOS = [3.3, 2.2, 1.6, 1.25, 1.0, 0.82];
const FINAL = 3.7;
const WHEEL_R = 0.33;
const MASS = 1450;
const EFF = 0.88;
const TRACTION = 1.05 * MASS * 9.81;
export const LIMITER = 7800;
export const MAX_RPM = 9000;
export const DISTANCE = 402;
const SHIFT_TIME = 0.22;

export const WINDOW: Record<Level, [number, number]> = {
  1: [6400, 7700],
  2: [6900, 7650],
  3: [7150, 7650],
};

const TORQUE: [number, number][] = [
  [0, 200],
  [1000, 220],
  [2500, 330],
  [4500, 420],
  [6000, 410],
  [7000, 370],
  [7800, 320],
];

export function torque(rpm: number): number {
  if (rpm >= LIMITER) return 0;
  for (let i = 1; i < TORQUE.length; i++) {
    const [r1, t1] = TORQUE[i];
    const [r0, t0] = TORQUE[i - 1];
    if (rpm <= r1) return t0 + ((t1 - t0) * (rpm - r0)) / (r1 - r0);
  }
  return 0;
}

export type SimState = {
  t: number; // seconds since green
  v: number; // m/s
  x: number; // metres
  gear: number; // 0-based
  rpm: number;
  shiftLeft: number; // seconds remaining in a shift
  limiterTime: number; // time spent on the limiter in this gear
  topSpeed: number;
  done: boolean;
};

export const initialSim = (): SimState => ({ t: 0, v: 0, x: 0, gear: 0, rpm: 3000, shiftLeft: 0, limiterTime: 0, topSpeed: 0, done: false });

export function wheelRpm(v: number, gear: number) {
  return (v / (2 * Math.PI * WHEEL_R)) * 60 * RATIOS[gear] * FINAL;
}

/** Advance the simulation by dt seconds (call with small fixed steps). */
export function step(s: SimState, dt: number): void {
  if (s.done) return;
  const fromWheels = wheelRpm(s.v, s.gear);
  // Clutch slip at launch keeps first gear near 3,000 rpm.
  s.rpm = s.gear === 0 ? Math.max(fromWheels, 3000) : Math.max(fromWheels, 1000);
  let drive = 0;
  if (s.shiftLeft > 0) {
    s.shiftLeft -= dt;
  } else {
    // Limiter: hard cut that makes the needle bounce just under the line.
    if (s.rpm >= LIMITER) s.limiterTime += dt;
    drive = Math.min(TRACTION, (torque(s.rpm) * RATIOS[s.gear] * FINAL * EFF) / WHEEL_R);
  }
  const resist = 0.378 * s.v * s.v + 170;
  const a = (drive - resist) / MASS;
  s.v = Math.max(0, s.v + a * dt);
  // Rev-limited engines can't spin past the cut: cap speed for this gear.
  const vCap = (LIMITER * 2 * Math.PI * WHEEL_R) / (60 * RATIOS[s.gear] * FINAL);
  if (s.v > vCap) s.v = vCap;
  s.x += s.v * dt;
  s.t += dt;
  s.topSpeed = Math.max(s.topSpeed, s.v * 3.6);
  if (s.x >= DISTANCE) s.done = true;
}

export type ShiftQuality = "perfect" | "good" | "early" | "late";

export function shift(s: SimState, level: Level): ShiftQuality | null {
  if (s.done || s.shiftLeft > 0 || s.gear >= RATIOS.length - 1) return null;
  const [lo, hi] = WINDOW[level];
  const r = s.rpm;
  let q: ShiftQuality;
  if (s.limiterTime > 0.15) q = "late";
  else if (r >= lo && r <= hi) q = "perfect";
  else if (r >= lo - 500 && r < lo) q = "good";
  else if (r > hi) q = "good";
  else q = "early";
  s.gear++;
  s.shiftLeft = SHIFT_TIME;
  s.limiterTime = 0;
  return q;
}

export const LEVEL_MULT: Record<Level, number> = { 1: 1, 2: 1.25, 3: 1.5 };

/** Time score + shift-quality score (a rate, so using more gears is not rewarded by itself). */
export function gearScore(time: number, perfect: number, good: number, shifts: number, level: Level): number {
  const quality = shifts > 0 ? (perfect + 0.5 * good) / shifts : 0;
  return Math.round((Math.max(0, (20 - time) * 150) + 600 * quality) * LEVEL_MULT[level]);
}
