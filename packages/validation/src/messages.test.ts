import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain script without types
import { usedKeys } from "../../../tests/tools/i18n-keys.mjs";
const load = (l: string) => JSON.parse(readFileSync(new URL(`../../../apps/web/src/messages/${l}.json`, import.meta.url), "utf8")) as Record<string, unknown>;
const flat = (o: Record<string, unknown>, p = ""): Record<string, string> => Object.assign({}, ...Object.entries(o).map(([k, v]) => (typeof v === "string" ? { [p + k]: v } : flat(v as Record<string, unknown>, `${p}${k}.`))));
const en = flat(load("en")), ar = flat(load("ar"));
const args = (s: string) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).filter((x) => x !== undefined).sort().join();
describe("translations", () => {
  it("has the same keys in English and Arabic", () => { expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort()); });
  it("uses the same placeholders in both", () => { for (const k of Object.keys(en)) expect([k, args(ar[k]!)]).toEqual([k, args(en[k]!)]); });
  it("covers every key the player app calls", () => {
    const missing = [...(usedKeys(".") as Map<string, Set<string>>).keys()].filter((k) => (k.includes("${") ? !Object.keys(en).some((e) => e.startsWith(k.slice(0, k.indexOf("${")))) : !(k in en)));
    expect(missing).toEqual([]);
  });
});
