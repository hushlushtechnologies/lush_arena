import { Rng, type GameLogic } from "@lush/game-sdk";

const HZ = 20;
const LAYOUT = { 1: { cols: 4, rows: 4 }, 2: { cols: 5, rows: 4 }, 3: { cols: 6, rows: 4 } } as const;
export interface MemoryState {
  cols: number; rows: number; deck: number[]; matched: boolean[]; open: number[]; hideIn: number;
  pairs: number; streak: number; bestStreak: number; misses: number; points: number; ticksLeft: number;
}
export const memoryClash: GameLogic<MemoryState> = {
  id: "memory-clash", version: 1, hz: HZ, maxTicks: 90 * HZ, maxInputsPerSecond: 10,
  init(seed, difficulty) {
    const { cols, rows } = LAYOUT[difficulty];
    const n = cols * rows;
    const deck = new Rng(seed).shuffle(Array.from({ length: n }, (_, i) => Math.floor(i / 2)));
    return { cols, rows, deck, matched: Array(n).fill(false), open: [], hideIn: 0, pairs: 0, streak: 0, bestStreak: 0, misses: 0, points: 0, ticksLeft: 90 * HZ };
  },
  apply(s, [i]) {
    if (i === undefined || s.deck[i] === undefined || s.matched[i] || s.open.includes(i)) return;
    if (s.open.length === 2) { s.open = []; s.hideIn = 0; } // the next tap skips the wait
    s.open.push(i);
    if (s.open.length < 2) return;
    const [a, b] = s.open as [number, number];
    if (s.deck[a] === s.deck[b]) {
      s.matched[a] = s.matched[b] = true;
      s.open = [];
      s.pairs++;
      s.points += 100 + s.streak * 25;
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      if (s.pairs * 2 === s.deck.length) s.points += Math.floor(s.ticksLeft / HZ) * 10;
    } else {
      s.streak = 0;
      s.misses++;
      s.points = Math.max(0, s.points - 5);
      s.hideIn = 16;
    }
  },
  tick(s) {
    s.ticksLeft--;
    if (s.hideIn > 0 && --s.hideIn === 0) s.open = [];
  },
  done: (s) => s.ticksLeft <= 0 || s.pairs * 2 === s.deck.length,
  score: (s) => s.points,
  stats: (s) => ({ pairs: s.pairs, misses: s.misses, bestStreak: s.bestStreak, secondsLeft: Math.max(0, Math.floor(s.ticksLeft / HZ)) }),
};
export default memoryClash;
