import { clamp, Rng, type GameLogic } from "@lush/game-sdk";

const HZ = 250; // 4 ms resolution
export const ROUNDS = 12;
const TIMEOUT = 1.4 * HZ;
interface Round { wait: number; cell: number; decoy: boolean }
export interface ReflexState {
  rounds: Round[]; index: number; phase: "wait" | "live" | "rest" | "over"; t: number;
  hits: number; wrong: number; missed: number; falseStarts: number; reactions: number[]; points: number;
  last: { kind: "hit" | "wrong" | "missed" | "falseStart" | "held"; ms: number } | null;
}
const next = (s: ReflexState) => { s.phase = "rest"; s.t = 0; };
export const reflexBattle: GameLogic<ReflexState> = {
  id: "reflex-battle", version: 1, hz: HZ, maxTicks: ROUNDS * HZ * 5, maxInputsPerSecond: 12,
  init(seed, difficulty) {
    const rng = new Rng(seed);
    const decoys = new Set(rng.shuffle(Array.from({ length: ROUNDS - 1 }, (_, i) => i + 1)).slice(0, difficulty));
    const rounds = Array.from({ length: ROUNDS }, (_, i) => ({ wait: rng.int(Math.round(0.8 * HZ), Math.round(2.4 * HZ)), cell: rng.int(0, 8), decoy: decoys.has(i) }));
    return { rounds, index: 0, phase: "wait", t: 0, hits: 0, wrong: 0, missed: 0, falseStarts: 0, reactions: [], points: 0, last: null };
  },
  apply(s, [cell]) {
    const r = s.rounds[s.index];
    if (!r || cell === undefined) return;
    if (s.phase === "wait") {
      s.falseStarts++;
      s.points = Math.max(0, s.points - 150);
      s.last = { kind: "falseStart", ms: 0 };
      s.t = 0; // the wait restarts, so guessing never pays
      if (s.falseStarts > 20) s.phase = "over";
    } else if (s.phase === "live") {
      const ms = Math.round((s.t / HZ) * 1000);
      if (r.decoy || cell !== r.cell) {
        s.wrong++;
        s.points = Math.max(0, s.points - 100);
        s.last = { kind: "wrong", ms };
      } else {
        s.hits++;
        s.reactions.push(ms);
        s.points += clamp(Math.round(1000 - Math.max(0, ms - 180) * 1.6), 100, 1000);
        s.last = { kind: "hit", ms };
      }
      next(s);
    }
  },
  tick(s) {
    const r = s.rounds[s.index];
    if (!r || s.phase === "over") return;
    s.t++;
    if (s.phase === "wait" && s.t >= r.wait) { s.phase = "live"; s.t = 0; }
    else if (s.phase === "live" && s.t >= TIMEOUT) {
      if (r.decoy) { s.points += 300; s.last = { kind: "held", ms: 0 }; } else { s.missed++; s.last = { kind: "missed", ms: 0 }; }
      next(s);
    } else if (s.phase === "rest" && s.t >= 0.6 * HZ) {
      s.index++;
      s.t = 0;
      s.phase = s.index >= ROUNDS ? "over" : "wait";
    }
  },
  done: (s) => s.phase === "over",
  score: (s) => s.points,
  stats(s) {
    const tries = s.hits + s.wrong + s.missed + s.falseStarts;
    return {
      hits: s.hits, wrong: s.wrong, missed: s.missed, falseStarts: s.falseStarts,
      accuracy: tries ? Math.round((s.hits / tries) * 100) : 0,
      avgMs: s.reactions.length ? Math.round(s.reactions.reduce((a, b) => a + b, 0) / s.reactions.length) : 0,
      bestMs: s.reactions.length ? Math.min(...s.reactions) : 0,
    };
  },
};
export default reflexBattle;
