import { clamp, Rng, triangle, type GameLogic } from "@lush/game-sdk";

const HZ = 120;
export const COURT = { w: 800, h: 480, floor: 440 } as const;
export const BALL_R = 17;
export const HOOP_W = 62;
export const RIM_R = 4;
const GRAVITY = 980 / (HZ * HZ); // units per tick squared
const RESTITUTION = 0.62;
export interface BasketState {
  shot: number; spot: { x: number; y: number }; ball: { x: number; y: number; vx: number; vy: number; live: boolean; touched: boolean; age: number; scored: boolean };
  hoop: { x: number; y: number; drift: number }; makes: number; swishes: number; attempts: number; streak: number; bestStreak: number;
  points: number; ticksLeft: number; t: number; reload: number; last: { kind: "swish" | "make" | "miss"; points: number; at: number } | null; rng: Rng;
}
const newSpot = (s: BasketState) => {
  s.spot = { x: s.rng.int(90, 330), y: s.rng.int(300, 380) };
  s.ball = { x: s.spot.x, y: s.spot.y, vx: 0, vy: 0, live: false, touched: false, age: 0, scored: false };
};
export const hoopX = (s: BasketState) => s.hoop.x + (s.makes >= 4 ? (triangle(s.t, 480) * 2 - 1) * s.hoop.drift : 0);

/** Push the ball out of a fixed circle (rim end) and reflect it. */
function hitPoint(b: BasketState["ball"], px: number, py: number) {
  const dx = b.x - px;
  const dy = b.y - py;
  const d = Math.sqrt(dx * dx + dy * dy);
  const min = BALL_R + RIM_R;
  if (d >= min || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  b.x = px + nx * min;
  b.y = py + ny * min;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) { b.vx -= (1 + RESTITUTION) * vn * nx; b.vy -= (1 + RESTITUTION) * vn * ny; b.touched = true; }
}

export const basketClash: GameLogic<BasketState> = {
  id: "basket-clash", version: 1, hz: HZ, maxTicks: 60 * HZ, maxInputsPerSecond: 10,
  init(seed, difficulty) {
    const rng = new Rng(seed);
    const s = { shot: 0, hoop: { x: 640, y: 200 - difficulty * 10, drift: 20 + difficulty * 25 }, makes: 0, swishes: 0, attempts: 0, streak: 0, bestStreak: 0,
      points: 0, ticksLeft: 60 * HZ, t: 0, reload: 0, last: null, rng } as unknown as BasketState;
    newSpot(s);
    return s;
  },
  /** Velocity in units per second. */
  apply(s, [vx = 0, vy = 0]) {
    if (s.ball.live || s.reload > 0) return;
    s.ball.live = true;
    s.ball.vx = clamp(vx, -900, 900) / HZ;
    s.ball.vy = clamp(vy, -1100, 200) / HZ;
    s.attempts++;
    s.shot++;
  },
  tick(s) {
    s.ticksLeft--;
    s.t++;
    if (s.reload > 0 && --s.reload === 0) newSpot(s);
    const b = s.ball;
    if (!b.live) return;
    b.age++;
    const prevY = b.y;
    b.vy += GRAVITY;
    b.x += b.vx;
    b.y += b.vy;
    const hx = hoopX(s);
    const { y: hy } = s.hoop;
    const board = hx + HOOP_W / 2 + 14;
    if (b.x + BALL_R > board && b.x - BALL_R < board + 10 && b.y > hy - 95 && b.y < hy + 22) {
      if (b.vx > 0 && b.x < board) { b.x = board - BALL_R; b.vx = -b.vx * RESTITUTION; b.touched = true; }
      else if (b.vx < 0 && b.x > board) { b.x = board + 10 + BALL_R; b.vx = -b.vx * RESTITUTION; b.touched = true; }
    }
    hitPoint(b, hx - HOOP_W / 2, hy);
    hitPoint(b, hx + HOOP_W / 2, hy);
    if (!b.scored && b.vy > 0 && prevY < hy + 6 && b.y >= hy + 6 && Math.abs(b.x - hx) < HOOP_W / 2 - 6) {
      b.scored = true;
      b.vx *= 0.35;
      s.makes++;
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      if (!b.touched) s.swishes++;
      const pts = (b.touched ? 2 : 3) + (s.streak >= 3 ? 1 : 0);
      s.points += pts;
      s.last = { kind: b.touched ? "make" : "swish", points: pts, at: s.t };
    }
    if (b.y > COURT.floor + 40 || b.x < -60 || b.x > COURT.w + 60 || b.age > 3 * HZ) {
      if (!b.scored) { s.streak = 0; s.last = { kind: "miss", points: 0, at: s.t }; }
      b.live = false;
      b.x = -999;
      s.reload = 24;
    }
  },
  done: (s) => s.ticksLeft <= 0,
  score: (s) => s.points,
  stats: (s) => ({ makes: s.makes, attempts: s.attempts, swishes: s.swishes, bestStreak: s.bestStreak, accuracy: s.attempts ? Math.round((s.makes / s.attempts) * 100) : 0 }),
};
export default basketClash;
