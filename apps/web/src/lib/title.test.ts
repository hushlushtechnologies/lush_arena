import { expect, test } from "vitest";
import { coverTitle } from "./title";
test("short words reach the largest size and long words shrink to the width of the cover", () => {
  expect(coverTitle("XO Clash")).toEqual([{ text: "XO", size: 21 }, { text: "Clash", size: 21 }]);
  const [penalty] = coverTitle("Penalty Clash");
  expect(penalty!.size).toBeLessThan(21);
  expect(penalty!.size).toBeGreaterThan(17);
});
test("a name never takes more than two lines, in both languages", () => {
  expect(coverTitle("تحدي ركلات الترجيح").map((l) => l.text)).toEqual(["تحدي ركلات", "الترجيح"]);
  expect(coverTitle("The Very Long Name").map((l) => l.text)).toEqual(["The Very", "Long Name"]);
  expect(coverTitle("Chess")).toHaveLength(1);
});
test("an unknown script still gets a safe size", () => { for (const l of coverTitle("Щелкунчик")) expect(l.size).toBeLessThanOrEqual(14); });
