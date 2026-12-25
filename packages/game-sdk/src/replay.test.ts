import { describe, expect, it } from "vitest";
import { InvalidReplay, replay, Rng, Runner, type Difficulty, type GameLogic } from "./index";
import xo from "../../../games/xo-clash/src/logic";
import memory from "../../../games/memory-clash/src/logic";
import reflex from "../../../games/reflex-battle/src/logic";
import tower, { stabilityOf } from "../../../games/tower-clash/src/logic";
import basket, { hoopX, type BasketState } from "../../../games/basket-clash/src/logic";
import blocks, { COLS, fits, ROWS } from "../../../games/block-battle/src/logic";

/** Random but legal-looking inputs for each game. */
const bots: [GameLogic<any>, (r: Rng, s: any) => number[]][] = [
  [xo, (r) => [r.int(0, 8)]],
  [memory, (r) => [r.int(0, 23)]],
  [reflex, (r, s) => [s.phase === "live" ? s.rounds[s.index].cell : r.int(0, 8)]],
  [tower, () => []],
  [basket, (r) => [r.int(200, 700), -r.int(500, 1000)]],
  [blocks, (r) => [r.int(1, 5)]],
];

describe.each(bots)("$id replay", (logic, act) => {
  it.each([1, 2, 3] as Difficulty[])("live play and server replay agree at difficulty %i", (d) => {
    for (let seed = 1; seed <= 8; seed++) {
      const rng = new Rng(seed * 977);
      const run = new Runner(logic, seed * 7919, d);
      run.start(0);
      let now = 0;
      while (!run.finished && now < 200_000) {
        now += rng.next() * 60; // uneven frame times, like a real browser
        run.advanceTo(now);
        if (rng.next() < 0.12) run.input(now, ...act(rng, run.state));
      }
      expect(run.finished).toBe(true);
      const r = replay(logic, seed * 7919, d, run.log);
      expect(r.score).toBe(run.score);
      expect(r.stats).toEqual(logic.stats(run.state));
      expect(r.ticks).toBe(run.tick);
    }
  });
  it("gives the same challenge to everyone with the same seed, and a different one otherwise", () => {
    expect(JSON.stringify(logic.init(5, 2))).toBe(JSON.stringify(logic.init(5, 2)));
    const variants = new Set([9001, 48271, 777123, 31337, 123456789, 4000000001].map((s) => JSON.stringify({ ...logic.init(s, 2), rng: 0 })));
    expect(variants.size).toBeGreaterThan(1);
  });
  it("rejects tampered logs", () => {
    expect(() => replay(logic, 1, 1, [[5, 1], [3, 1]])).toThrow(InvalidReplay);
    expect(() => replay(logic, 1, 1, [[0.5, 1]])).toThrow(InvalidReplay);
    expect(() => replay(logic, 1, 1, [[logic.maxTicks + 1, 1]])).toThrow(InvalidReplay);
    expect(() => replay(logic, 1, 1, Array.from({ length: 50_000 }, () => [0, 1] as const))).toThrow(InvalidReplay);
  });
});

describe("game rules", () => {
  it("memory: a perfect game clears the board and earns a time bonus", () => {
    const s = memory.init(3, 1);
    for (let p = 0; p < 8; p++) s.deck.forEach((v, i) => v === p && memory.apply(s, [i]));
    expect(memory.done(s)).toBe(true);
    expect(memory.stats(s)).toMatchObject({ pairs: 8, misses: 0, bestStreak: 8 });
    expect(memory.score(s)).toBe(800 + 25 * 28 + 900);
  });
  it("memory: a mismatch breaks the streak and hides both cards", () => {
    const s = memory.init(3, 1);
    const b = s.deck.findIndex((v) => v !== s.deck[0]);
    memory.apply(s, [0]); memory.apply(s, [b]);
    expect(s.open).toHaveLength(2);
    for (let i = 0; i < 16; i++) memory.tick(s);
    expect(s.open).toHaveLength(0);
    expect(s.misses).toBe(1);
  });
  it("reflex: tapping early is a false start and restarts the wait", () => {
    const s = reflex.init(1, 1);
    for (let i = 0; i < 100; i++) reflex.tick(s);
    reflex.apply(s, [0]);
    expect(s.falseStarts).toBe(1);
    expect(s.t).toBe(0);
    expect(s.index).toBe(0);
  });
  it("reflex: faster is worth more", () => {
    const at = (ms: number) => {
      const s = reflex.init(1, 1);
      while (s.phase !== "live") reflex.tick(s);
      for (let i = 0; i < ms / 4; i++) reflex.tick(s);
      reflex.apply(s, [s.rounds[0]!.cell]);
      return s.points;
    };
    expect(at(200)).toBeGreaterThan(at(400));
    expect(at(400)).toBeGreaterThan(at(800));
  });
  it("tower: stability follows the centre of mass", () => {
    expect(stabilityOf([0, 0, 0]).margin).toBe(1);
    expect(stabilityOf([0, 40]).margin).toBeCloseTo(0.2);
    // each step is legal alone, but the combined weight leans past the base
    expect(stabilityOf([0, 40, 80]).margin).toBeLessThan(0);
  });
  it("basket: some shot scores from every generated spot", () => {
    for (let seed = 1; seed <= 25; seed++) {
      let ok = false;
      for (let vx = 200; vx <= 700 && !ok; vx += 10) for (let vy = -1000; vy <= -550 && !ok; vy += 10) {
        const s = basket.init(seed, 2) as BasketState;
        basket.apply(s, [vx, vy]);
        for (let i = 0; i < 360 && s.ball.live; i++) basket.tick(s);
        ok = s.makes === 1;
      }
      expect(ok, `seed ${seed}`).toBe(true);
    }
    expect(hoopX(basket.init(1, 1) as BasketState)).toBe(640);
  });
  it("blocks: a completed row clears, scores and shifts the stack down", () => {
    const s = blocks.init(1, 1);
    s.grid[ROWS - 1] = Array(COLS).fill(1);
    s.grid[ROWS - 2]![0] = 7;
    s.grid[ROWS - 1]![0] = 0;
    s.piece = { kind: 0, m: [[1]], x: 0, y: ROWS - 4 };
    s.grid[ROWS - 2]![0] = 0; s.grid[ROWS - 2]![8] = 7;
    expect(fits(s, s.piece.m, 0, ROWS - 1)).toBe(true);
    blocks.apply(s, [5]);
    expect(s.rows).toBe(1);
    expect(s.points).toBe(100 + 6);
    expect(s.grid[ROWS - 1]![8]).toBe(7);
  });
});
