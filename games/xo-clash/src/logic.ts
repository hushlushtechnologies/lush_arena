import { Rng, type GameLogic } from "@lush/game-sdk";

export type Cell = 0 | 1 | 2; // 0 empty, 1 gold (X), 2 champagne (O)
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]] as const;

export function winningLine(b: readonly Cell[]): readonly number[] | null {
  for (const l of LINES) if (b[l[0]] !== 0 && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return l;
  return null;
}
export const isFull = (b: readonly Cell[]) => b.every((c) => c !== 0);
export const other = (c: Cell): Cell => (c === 1 ? 2 : 1);

/** Exhaustive search: positive is good for `me`. */
function minimax(b: Cell[], turn: Cell, me: Cell, depth: number): number {
  const w = winningLine(b);
  if (w) return b[w[0]!] === me ? 10 - depth : depth - 10;
  if (isFull(b)) return 0;
  let best = turn === me ? -99 : 99;
  for (let i = 0; i < 9; i++) {
    if (b[i] !== 0) continue;
    b[i] = turn;
    const v = minimax(b, other(turn), me, depth + 1);
    b[i] = 0;
    best = turn === me ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}

export function houseMove(board: readonly Cell[], me: Cell, difficulty: number, rng: Rng): number {
  const b = [...board] as Cell[];
  const open = b.flatMap((c, i) => (c === 0 ? [i] : []));
  const pick = () => open[rng.int(0, open.length - 1)]!;
  if (difficulty === 1) return pick();
  if (difficulty === 2) {
    for (const who of [me, other(me)]) for (const i of open) {
      b[i] = who;
      const hit = winningLine(b);
      b[i] = 0;
      if (hit) return i;
    }
    return pick();
  }
  let best = -99;
  let moves: number[] = [];
  for (const i of open) {
    b[i] = me;
    const v = minimax(b, other(me), me, 1);
    b[i] = 0;
    if (v > best) { best = v; moves = [i]; } else if (v === best) moves.push(i);
  }
  return moves[rng.int(0, moves.length - 1)]!;
}

export interface XoState {
  board: Cell[]; turn: Cell; you: Cell; outcome: "win" | "loss" | "draw" | "timeout" | null;
  thinking: number; ticksLeft: number; moves: number; difficulty: number; rng: Rng;
}
const settle = (s: XoState) => {
  const w = winningLine(s.board);
  if (w) s.outcome = s.board[w[0]!] === s.you ? "win" : "loss";
  else if (isFull(s.board)) s.outcome = "draw";
};

/** Practice mode against the house. Multiplayer XO is turn-based on the server and uses the helpers above. */
export const xoClash: GameLogic<XoState> = {
  id: "xo-clash", version: 1, hz: 10, maxTicks: 900, maxInputsPerSecond: 4,
  init(seed, difficulty) {
    const rng = new Rng(seed);
    const you: Cell = rng.next() < 0.5 ? 1 : 2;
    return { board: Array<Cell>(9).fill(0), turn: 1, you, outcome: null, thinking: 6, ticksLeft: 900, moves: 0, difficulty, rng };
  },
  apply(s, [cell]) {
    if (s.outcome || s.turn !== s.you || cell === undefined || s.board[cell] !== 0) return;
    s.board[cell] = s.you;
    s.moves++;
    s.turn = other(s.turn);
    s.thinking = 6;
    settle(s);
  },
  tick(s) {
    if (s.outcome) return;
    if (--s.ticksLeft <= 0) { s.outcome = "timeout"; return; }
    if (s.turn === s.you || --s.thinking > 0) return;
    s.board[houseMove(s.board, s.turn, s.difficulty, s.rng)] = s.turn;
    s.turn = other(s.turn);
    settle(s);
  },
  done: (s) => s.outcome !== null,
  score(s) {
    const base = s.outcome === "win" ? 100 : s.outcome === "draw" ? 40 : 0;
    return base * s.difficulty + (s.outcome === "win" ? Math.floor(s.ticksLeft / 30) : 0);
  },
  stats: (s) => ({ outcome: s.outcome === "win" ? 1 : s.outcome === "draw" ? 0 : -1, moves: s.moves }),
};
export default xoClash;
