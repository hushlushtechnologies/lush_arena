import { clamp, Rng, triangle, type GameLogic } from "@lush/game-sdk";

const HZ = 60;
export const BLOCK_W = 100;
export const BLOCK_H = 34;
export const REACH = 170;
const FALL = 9;
const PERFECT = 5;
export interface TowerState {
  xs: number[]; phase: number; craneX: number; falling: { x: number; t: number } | null; period: number; basePeriod: number;
  points: number; streak: number; perfects: number; lost: number; stability: number; toppledAt: number | null; ticksLeft: number;
  best: number; last: { kind: "perfect" | "placed" | "lost"; at: number } | null; t: number; rng: Rng;
}

/**
 * Real statics, not a visual trick: for every level, the centre of mass of everything above must sit
 * inside the block that carries it. Returns the tightest margin (1 = perfectly centred, <0 = falls)
 * and the level where it occurs.
 */
export function stabilityOf(xs: readonly number[]): { margin: number; level: number } {
  let sum = 0;
  let margin = 1;
  let level = 0;
  for (let i = xs.length - 1; i > 0; i--) {
    sum += xs[i]!;
    const com = sum / (xs.length - i);
    const m = 1 - Math.abs(com - xs[i - 1]!) / (BLOCK_W / 2);
    if (m < margin) { margin = m; level = i; }
  }
  return { margin, level };
}

export const towerClash: GameLogic<TowerState> = {
  id: "tower-clash", version: 1, hz: HZ, maxTicks: 60 * HZ, maxInputsPerSecond: 8,
  init(seed, difficulty) {
    const rng = new Rng(seed);
    const basePeriod = [0, 210, 170, 135][difficulty]!;
    return { xs: [0], phase: rng.int(0, basePeriod), craneX: 0, falling: null, period: basePeriod, basePeriod, points: 0, streak: 0, perfects: 0,
      lost: 0, stability: 1, toppledAt: null, ticksLeft: 60 * HZ, best: 0, last: null, t: 0, rng };
  },
  apply(s) { if (!s.falling && s.toppledAt === null) s.falling = { x: s.craneX, t: 0 }; },
  tick(s) {
    s.ticksLeft--;
    s.t++;
    s.phase++;
    s.craneX = Math.round((triangle(s.phase, s.period) * 2 - 1) * REACH);
    if (!s.falling || ++s.falling.t < FALL) return;
    const top = s.xs[s.xs.length - 1]!;
    let x = s.falling.x;
    const off = Math.abs(x - top);
    s.falling = null;
    if (off >= BLOCK_W / 2) { s.lost++; s.streak = 0; s.last = { kind: "lost", at: s.t }; }
    else {
      const perfect = off <= PERFECT;
      if (perfect) { x = top; s.streak++; s.perfects++; } else s.streak = 0;
      s.xs.push(x);
      s.points += 20 + Math.round((1 - off / (BLOCK_W / 2)) * 30) + (perfect ? Math.min(s.streak, 8) * 10 : 0);
      s.last = { kind: perfect ? "perfect" : "placed", at: s.t };
      const { margin, level } = stabilityOf(s.xs);
      s.stability = clamp(margin, 0, 1);
      if (margin < 0) s.toppledAt = level;
      else s.best = s.xs.length - 1;
    }
    s.period = Math.max(78, s.basePeriod - (s.xs.length - 1) * 4);
    s.phase = s.rng.int(0, s.period); // the next block enters from an unpredictable side
  },
  done: (s) => s.ticksLeft <= 0 || s.toppledAt !== null || s.lost >= 3,
  score: (s) => s.points,
  stats: (s) => ({ blocks: s.best, heightM: s.best * 3, perfects: s.perfects, lost: s.lost, stability: Math.round(s.stability * 100), toppled: s.toppledAt === null ? 0 : 1 }),
};
export default towerClash;
