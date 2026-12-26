import AxeBuilder from "@axe-core/playwright";
import { ADMIN_MODULES } from "@lush/types";
import { expect, test } from "@playwright/test";
import { ADMIN, signIn, WEB } from "./helpers";
const web = ["/", "/games", "/games/xo-clash", "/play/memory-clash", "/multiplayer", "/leaderboards", "/membership", "/wallet", "/friends", "/settings", "/settings/safety", "/help", "/notifications", "/achievements", "/legal/terms", "/tournaments", "/player/zayd_vex", "/recent", "/favourites", "/settings/appearance", "/play/xo-clash", "/not-a-page"];
const open = ["/login", "/register", "/forgot", "/ar", "/ar/games"];
const admin = ADMIN_MODULES.map((m) => (m.key === "dashboard" ? "/" : `/${m.key}`)); // all 42
for (const theme of ["light", "dark"] as const) for (const [name, base, paths, who] of [["player pages", WEB, web, "Elite"], ["signed-out pages", WEB, open, null], ["admin pages", ADMIN, admin, "Super Admin"]] as const) {
  test(`${name}, ${theme}: no WCAG A/AA violations, no sideways scroll on a phone`, async ({ browser }) => {
    test.setTimeout(480_000);
    const ctx = await browser.newContext({ colorScheme: theme, reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    if (who) await signIn(ctx, who, base === ADMIN);
    const page = await ctx.newPage();
    const found: string[] = [];
    for (const p of paths) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(base + p); await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => null); await page.waitForTimeout(300);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      for (const v of r.violations) found.push(`${p} ${v.id} x${v.nodes.length}: ${v.nodes.slice(0, 2).map((n) => `${n.target.join(" ")} ${(n.any[0]?.message ?? n.all[0]?.message ?? "").slice(0, 160)}`).join(" | ")}`);
      await page.setViewportSize({ width: 360, height: 780 }); await page.waitForTimeout(250);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      if (sw! > cw!) found.push(`${p} scrolls sideways at 360: ${sw} > ${cw}`);
    }
    await ctx.close();
    expect(found, found.join("\n")).toEqual([]);
  });
}
