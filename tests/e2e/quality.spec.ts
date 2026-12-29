import AxeBuilder from "@axe-core/playwright";
import { ADMIN_MODULES } from "@lush/types";
import { expect, test } from "@playwright/test";
import { ADMIN, signIn, WEB } from "./helpers";
const web = ["/", "/lobby", "/lobby/games", "/lobby/games/xo-clash", "/lobby/games/nexora-hunt", "/play/memory-clash", "/multiplayer", "/leaderboards", "/membership", "/wallet", "/friends", "/settings", "/settings/safety", "/help", "/notifications", "/achievements", "/legal/terms", "/tournaments", "/player/zayd_vex", "/recent", "/favourites", "/settings/appearance", "/play/xo-clash", "/not-a-page"];
const open = ["/login", "/register", "/forgot", "/ar/lobby", "/ar/lobby/games"];
const site = ["/", "/games", "/games/xo-clash", "/games/nexora-hunt", "/games/air-hockey", "/characters", "/about", "/games/no-such-game", "/ar", "/ar/games", "/ar/games/xo-clash", "/ar/games/nexora-hunt", "/ar/characters", "/ar/about"];
const admin = ADMIN_MODULES.map((m) => (m.key === "dashboard" ? "/" : `/${m.key}`)); // all 42
for (const theme of ["light", "dark"] as const) for (const [name, base, paths, who] of [["public website", WEB, site, null], ["player pages", WEB, web, "Elite"], ["signed-out pages", WEB, open, null], ["admin pages", ADMIN, admin, "Super Admin"]] as const) {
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
      // The product was called LUSH ARENA before. The company, Hush Lush Technologies, keeps its name.
      const old = await page.evaluate(() => (document.title + " " + document.body.innerText + " " + [...document.querySelectorAll("[aria-label], [alt], [title]")].map((e) => ["aria-label", "alt", "title"].map((k) => e.getAttribute(k)).join(" ")).join(" ")).match(/.{0,20}(LUSH (?!Tech)|(?<!\p{L})لاش ).{0,20}/u)?.[0]);
      if (old) found.push(`${p} still shows the old name: ${old}`);
      for (const v of r.violations) found.push(`${p} ${v.id} x${v.nodes.length}: ${v.nodes.slice(0, 2).map((n) => `${n.target.join(" ")} ${(n.any[0]?.message ?? n.all[0]?.message ?? "").slice(0, 160)}`).join(" | ")}`);
      await page.setViewportSize({ width: 360, height: 780 }); await page.waitForTimeout(250);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      if (sw! > cw!) found.push(`${p} scrolls sideways at 360: ${sw} > ${cw}`);
    }
    await ctx.close();
    expect(found, found.join("\n")).toEqual([]);
  });
}

test("the headers fit at every width between a small phone and a tablet, in both languages, signed in and out", async ({ browser }) => {
  test.setTimeout(180_000);
  const found: string[] = [];
  for (const who of [null, "Elite"]) {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    if (who) await signIn(ctx, who, false);
    const page = await ctx.newPage();
    for (const p of ["/", "/ar", "/lobby", "/ar/lobby"]) {
      await page.goto(WEB + p); await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => null);
      for (const width of [360, 376, 384, 390, 402, 412, 421, 430, 450, 480, 501, 540, 600, 700, 768]) {
        await page.setViewportSize({ width, height: 800 }); await page.waitForFunction((w) => innerWidth === w, width); await page.waitForTimeout(120);
        const [left, right, sw] = await page.evaluate(() => { const r = [...document.querySelectorAll("header :is(a, button)")].map((e) => e.getBoundingClientRect()).filter((x) => x.width > 0); return [Math.min(...r.map((x) => x.left)), Math.max(...r.map((x) => x.right)), document.documentElement.scrollWidth]; });
        const logo = await page.evaluate(async () => { const e = [...document.querySelectorAll(".logo-wide, .logo-mark")].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.top < 80; }), url = e && /url\("(.+?)"\)/.exec(getComputedStyle(e).backgroundImage)?.[1]; if (!e || !url) return 0; const i = new Image(); i.src = url; await i.decode().catch(() => null); return i.naturalWidth ? e.getBoundingClientRect().width : 0; });
        if (logo < 46) found.push(`${who ?? "visitor"} ${p} at ${width}: the logo is ${Math.round(logo)} wide`);
        const over = await page.evaluate(() => { const r = [...document.querySelectorAll("header :is(a, button)")].map((e) => ({ n: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 20), b: e.getBoundingClientRect() })).filter((x) => x.b.width > 0 && x.b.top < 60).sort((a, b) => a.b.left - b.b.left); return r.slice(1).flatMap((x, i) => (r[i]!.b.right > x.b.left + 1 ? [`"${r[i]!.n}" covers "${x.n}"`] : [])); });
        if (over.length) found.push(`${who ?? "visitor"} ${p} at ${width}: ${over.join(", ")}`);
        if (left! < 0 || right! > width || sw! > width) found.push(`${who ?? "visitor"} ${p} at ${width}: ${Math.round(left!)} to ${Math.round(right!)}, page ${sw}`);
      }
    }
    await ctx.close();
  }
  expect(found, found.join("\n")).toEqual([]);
});
