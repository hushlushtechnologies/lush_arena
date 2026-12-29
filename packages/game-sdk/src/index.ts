/**
 * Nexora Gaming game SDK.
 *
 * Every score-based game is a deterministic simulation: the same seed plus the same input log always
 * gives the same result. The browser plays the simulation live and records inputs; the API replays the
 * log and records only the score it computed itself. A client can never submit a score.
 *
 * Determinism rules for game authors:
 *  - use only the seeded Rng, never Math.random or Date
 *  - use only + - * / and Math.sqrt/abs/min/max/floor/round. Math.sin, cos, pow and exp may differ
 *    between JavaScript engines in the last bit and would break replays.
 */
export type Args = readonly number[];
export type InputEvent = readonly [tick: number, ...args: number[]];
export type Stats = Record<string, number>;

export interface GameLogic<S = unknown> {
  id: string;
  version: number;
  /** Simulation ticks per second. */
  hz: number;
  maxTicks: number;
  /** Upper bound on inputs per second, used to reject automated floods. */
  maxInputsPerSecond: number;
  init(seed: number, difficulty: Difficulty): S;
  apply(state: S, args: Args): void;
  tick(state: S): void;
  done(state: S): boolean;
  score(state: S): number;
  stats(state: S): Stats;
}

export type Difficulty = 1 | 2 | 3;

/** mulberry32: small, fast and identical in every engine because it uses 32-bit integer maths only. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, maxInclusive: number): number { return min + Math.floor(this.next() * (maxInclusive - min + 1)); }
  shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [items[i], items[j]] = [items[j]!, items[i]!];
    }
    return items;
  }
}

export class InvalidReplay extends Error {}

export interface ReplayResult { score: number; stats: Stats; ticks: number; finished: boolean }

/** Shared by client and server so an enthusiastic but honest player can never produce a rejected log. */
export const inputBudget = (logic: Pick<GameLogic, "maxTicks" | "hz" | "maxInputsPerSecond">) => Math.ceil((logic.maxTicks / logic.hz) * logic.maxInputsPerSecond);

export function replay<S>(logic: GameLogic<S>, seed: number, difficulty: Difficulty, log: readonly InputEvent[]): ReplayResult {
  const limit = inputBudget(logic);
  if (log.length > limit) throw new InvalidReplay(`Too many inputs (${log.length} > ${limit})`);
  let prev = 0;
  for (const e of log) {
    if (!Array.isArray(e) || e.length < 1 || e.length > 8 || !e.every(Number.isSafeInteger)) throw new InvalidReplay("Malformed input");
    if (e[0] < prev || e[0] > logic.maxTicks) throw new InvalidReplay("Inputs out of order");
    prev = e[0];
  }
  const state = logic.init(seed, difficulty);
  let i = 0;
  let t = 0;
  for (; t <= logic.maxTicks; t++) {
    while (i < log.length && log[i]![0] === t && !logic.done(state)) { logic.apply(state, log[i]!.slice(1)); i++; }
    if (logic.done(state)) break;
    logic.tick(state);
  }
  if (i < log.length) throw new InvalidReplay("Inputs after the game ended");
  return { score: logic.score(state), stats: logic.stats(state), ticks: t, finished: logic.done(state) };
}

/** Live play in the browser. Produces exactly the log that replay() consumes. */
export class Runner<S = unknown> {
  state: S;
  tick = 0;
  readonly log: InputEvent[] = [];
  private startedAt: number | null = null;
  constructor(readonly logic: GameLogic<S>, readonly seed: number, readonly difficulty: Difficulty) {
    this.state = logic.init(seed, difficulty);
  }
  get running() { return this.startedAt !== null && !this.finished; }
  get finished() { return this.logic.done(this.state); }
  get score() { return this.logic.score(this.state); }
  get elapsedMs() { return (this.tick / this.logic.hz) * 1000; }
  start(now: number) { this.startedAt = now; }
  /** Rebuild a match from its saved inputs after a page reload. Call start() with the original start time next. */
  restore(log: readonly InputEvent[]) {
    for (const e of log) {
      while (this.tick < e[0] && !this.finished) { this.logic.tick(this.state); this.tick++; }
      if (this.finished) return;
      this.log.push(e);
      this.logic.apply(this.state, e.slice(1));
    }
  }
  /** Catch the simulation up to real time. A hidden tab cannot pause a match: it simply catches up. */
  advanceTo(now: number) {
    if (this.startedAt === null) return;
    const target = Math.floor(((now - this.startedAt) / 1000) * this.logic.hz);
    while (this.tick < target && !this.finished) { this.logic.tick(this.state); this.tick++; }
  }
  input(now: number, ...args: number[]) {
    if (!this.running) return;
    this.advanceTo(now);
    if (this.finished || this.log.length >= inputBudget(this.logic)) return;
    const ints = args.map(Math.round);
    this.log.push([this.tick, ...ints]);
    this.logic.apply(this.state, ints);
  }
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Triangle wave between 0 and 1 with the given period. Used where a sine would be unsafe for replays. */
export const triangle = (t: number, period: number) => {
  const p = (((t % period) + period) % period) / period;
  return p < 0.5 ? p * 2 : 2 - p * 2;
};
