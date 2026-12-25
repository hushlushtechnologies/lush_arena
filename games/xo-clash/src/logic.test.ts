import { describe, expect, it } from "vitest";
import { Rng } from "@lush/game-sdk";
import { houseMove, isFull, LINES, other, winningLine, type Cell } from "./logic";

describe("XO Clash rules", () => {
  it("detects every winning line for both marks", () => {
    for (const mark of [1, 2] as Cell[]) for (const l of LINES) {
      const b = Array<Cell>(9).fill(0);
      l.forEach((i) => (b[i] = mark));
      expect(winningLine(b)).toEqual(l);
    }
  });
  it("reports a full board with no line as a draw", () => {
    const b: Cell[] = [1, 2, 1, 1, 2, 2, 2, 1, 1];
    expect(winningLine(b)).toBeNull();
    expect(isFull(b)).toBe(true);
  });
  it("the hard house never loses, whatever the player does", () => {
    const explore = (b: Cell[], turn: Cell, house: Cell) => {
      const w = winningLine(b);
      if (w) { expect(b[w[0]!]).toBe(house); return; }
      if (isFull(b)) return;
      if (turn === house) { const n = [...b]; n[houseMove(b, house, 3, new Rng(1))] = house; explore(n, other(turn), house); }
      else b.forEach((c, i) => { if (c === 0) { const n = [...b]; n[i] = turn; explore(n, other(turn), house); } });
    };
    explore(Array<Cell>(9).fill(0), 1, 1);
    explore(Array<Cell>(9).fill(0), 1, 2);
  });
  it("the medium house takes a win and blocks a loss", () => {
    expect(houseMove([2, 2, 0, 1, 1, 0, 0, 0, 0], 2, 2, new Rng(1))).toBe(2);
    expect(houseMove([1, 1, 0, 0, 2, 0, 0, 0, 0], 2, 2, new Rng(1))).toBe(2);
  });
});
