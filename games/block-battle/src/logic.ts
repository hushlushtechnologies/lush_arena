import { Rng, type GameLogic } from "@lush/game-sdk";

const HZ = 60;
export const COLS = 9;
export const ROWS = 18;
export const LEFT = 1, RIGHT = 2, ROTATE = 3, DOWN = 4, DROP = 5;
/**
 * An original mixed set of three, four and five cell shards on a nine-wide field. It is deliberately not the
 * seven-tetromino, ten-wide arrangement used by other falling-block products (see docs/game-design/block-battle.md).
 */
export const SHARDS: readonly (readonly string[])[] = [
  ["###"], ["#.", "##"], ["##", "##"], [".#.", "###"], [".##", "##."], ["##.", ".##"], ["#..", "###"], ["..#", "###"], ["#.#", "###"], ["##.", "###"],
];
export type Matrix = number[][];
const toMatrix = (i: number): Matrix => SHARDS[i]!.map((r) => [...r].map((c) => (c === "#" ? 1 : 0)));
const rotate = (m: Matrix): Matrix => m[0]!.map((_, c) => m.map((r) => r[c]!).reverse());
export interface BlockState {
  grid: number[][]; piece: { kind: number; m: Matrix; x: number; y: number }; next: number; bag: number[]; gravity: number; startLevel: number;
  level: number; rows: number; points: number; bestClear: number; pieces: number; over: boolean; ticksLeft: number; t: number;
  cleared: { rows: number[]; at: number } | null; rng: Rng;
}
export function fits(s: BlockState, m: Matrix, x: number, y: number) {
  return m.every((r, dy) => r.every((c, dx) => !c || (x + dx >= 0 && x + dx < COLS && y + dy < ROWS && (y + dy < 0 || s.grid[y + dy]![x + dx] === 0))));
}
const draw = (s: BlockState) => { if (!s.bag.length) s.bag = s.rng.shuffle(SHARDS.map((_, i) => i)); return s.bag.pop()!; };
function spawn(s: BlockState) {
  const kind = s.next;
  const m = toMatrix(kind);
  s.next = draw(s);
  s.piece = { kind, m, x: Math.floor((COLS - m[0]!.length) / 2), y: 0 };
  s.pieces++;
  if (!fits(s, m, s.piece.x, 0)) s.over = true;
}
const ROW_POINTS = [0, 100, 250, 450, 700, 1000];
function lock(s: BlockState) {
  const { m, x, y, kind } = s.piece;
  m.forEach((r, dy) => r.forEach((c, dx) => { if (c && y + dy >= 0) s.grid[y + dy]![x + dx] = kind + 1; }));
  const full = s.grid.flatMap((r, i) => (r.every((c) => c !== 0) ? [i] : []));
  if (full.length) {
    s.grid = [...full.map(() => Array<number>(COLS).fill(0)), ...s.grid.filter((_, i) => !full.includes(i))];
    s.rows += full.length;
    s.bestClear = Math.max(s.bestClear, full.length);
    s.points += ROW_POINTS[full.length]! * s.level;
    s.level = s.startLevel + Math.floor(s.rows / 5);
    s.cleared = { rows: full, at: s.t };
  }
  spawn(s);
}
export const dropY = (s: BlockState) => { let y = s.piece.y; while (fits(s, s.piece.m, s.piece.x, y + 1)) y++; return y; };
export const blockBattle: GameLogic<BlockState> = {
  id: "block-battle", version: 1, hz: HZ, maxTicks: 120 * HZ, maxInputsPerSecond: 30,
  init(seed, difficulty) {
    const s = { grid: Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0)), bag: [], gravity: 0, startLevel: difficulty * 2 - 1, level: difficulty * 2 - 1,
      rows: 0, points: 0, bestClear: 0, pieces: 0, over: false, ticksLeft: 120 * HZ, t: 0, cleared: null, rng: new Rng(seed) } as unknown as BlockState;
    s.next = draw(s);
    spawn(s);
    return s;
  },
  apply(s, [a]) {
    const p = s.piece;
    if (a === LEFT && fits(s, p.m, p.x - 1, p.y)) p.x--;
    else if (a === RIGHT && fits(s, p.m, p.x + 1, p.y)) p.x++;
    else if (a === DOWN && fits(s, p.m, p.x, p.y + 1)) { p.y++; s.points += 1; s.gravity = 0; }
    else if (a === ROTATE) {
      const m = rotate(p.m);
      for (const k of [0, -1, 1, -2, 2]) if (fits(s, m, p.x + k, p.y)) { p.m = m; p.x += k; break; }
    } else if (a === DROP) { const y = dropY(s); s.points += (y - p.y) * 2; p.y = y; s.gravity = 0; lock(s); }
  },
  tick(s) {
    s.ticksLeft--;
    s.t++;
    if (++s.gravity < Math.max(5, 46 - s.level * 4)) return;
    s.gravity = 0;
    if (fits(s, s.piece.m, s.piece.x, s.piece.y + 1)) s.piece.y++;
    else lock(s);
  },
  done: (s) => s.over || s.ticksLeft <= 0,
  score: (s) => s.points,
  stats: (s) => ({ rows: s.rows, level: s.level, pieces: s.pieces, bestClear: s.bestClear, toppedOut: s.over ? 1 : 0 }),
};
export default blockBattle;
