import { expect, test } from "@playwright/test";
import { API, signIn, watch } from "./helpers";

type Demo = { staff: boolean; email: string; password: string; label: string };
const slugs = async () => ((await (await fetch(`${API}/games?locale=en&size=60`)).json()) as { items: { slug: string }[] }).items.map((g) => g.slug);

test("the header offers signing in to a visitor, and only the way into the Arena to a player", async ({ page, context }) => {
  const errors = watch(page), head = page.locator("header.head");
  await page.goto("/");
  await expect(head.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(head.getByRole("link", { name: "Join free" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Enter the Arena" })).toHaveCount(0);
  await signIn(context, "Free");
  await page.reload();
  await expect(head.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  await expect(head.getByRole("link", { name: "Join free" })).toHaveCount(0);
  await head.getByRole("link", { name: "Enter the Arena" }).click();
  await page.waitForURL("**/lobby");
  await expect(page.getByRole("region", { name: "Play now" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Play on the website asks a visitor to sign in and then opens the game they chose", async ({ page, request }) => {
  const who = ((await (await request.get(`${API}/auth/local/demo-accounts`)).json()) as Demo[]).find((x) => !x.staff && x.label.includes("Free"))!;
  await page.goto("/games/tower-clash");
  await page.getByRole("main").getByRole("link", { name: "Play", exact: true }).click();
  await page.waitForURL(/\/login\?next=/);
  await page.getByLabel("Email", { exact: true }).fill(who.email);
  await page.getByLabel("Password", { exact: true }).fill(who.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/lobby/games/tower-clash");
  // Without a chosen game, signing in leads back to the website, which now shows the way in.
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(who.email);
  await page.getByLabel("Password", { exact: true }).fill(who.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await expect(page.locator("header.head").getByRole("link", { name: "Enter the Arena" })).toBeVisible();
});

test("a crafted address cannot send someone to another site after signing in", async ({ page, context }) => {
  await signIn(context, "Free");
  for (const next of ["https://example.com", "//example.com", "/\\example.com"]) {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await expect.poll(() => new URL(page.url()).hostname).toBe("localhost");
    await expect(page.locator('a[href*="example.com"]')).toHaveCount(0);
  }
});

test("a visitor can practise without an account", async ({ page }) => {
  await page.goto("/games/memory-clash");
  await page.getByRole("link", { name: "Practise as a guest" }).click();
  await page.waitForURL("**/play/memory-clash");
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

test("every game has its introduction in both languages, and one that is not built cannot be played", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watch(page), all = await slugs();
  expect(all).toHaveLength(19);
  let open = 0;
  for (const at of ["", "/ar"]) for (const slug of all) { // English first: the site remembers the last language
    await page.goto(`${at}/games/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("dir", at ? "rtl" : "ltr");
    const play = await page.locator(`main .go a[href*="/login?next="]`).count(), shot = page.locator(".shots img");
    if (at) continue;
    if (play) { open++; await shot.scrollIntoViewIfNeeded(); await expect.poll(() => shot.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBe(1160); } // a real picture of a round
    else { await expect(page.getByText("This game is not open yet.")).toBeVisible(); await expect(page.locator('main .top a[href*="/play/"]')).toHaveCount(0); await expect(shot).toHaveCount(0); }
  }
  expect(open).toBe(6);
  expect(errors).toEqual([]);
});

test("the library filters by category and search, and says when nothing fits", async ({ page }) => {
  await page.goto("/games");
  const tiles = page.locator(".lib-main .tile:visible"), find = page.getByRole("searchbox", { name: "Search games" });
  await expect(tiles).toHaveCount(19);
  await page.getByRole("group", { name: "The game library" }).getByRole("button", { name: "Puzzle" }).click();
  await expect(tiles).toHaveCount(5); // two are open, three are announced
  await page.getByRole("group", { name: "The game library" }).getByRole("button", { name: "All" }).click();
  await find.fill("clash");
  await expect.poll(() => tiles.count()).toBeGreaterThan(3);
  await find.fill("nothing like this");
  await expect(page.getByText("No game matches. Try another word or category.")).toBeVisible();
});

test("LUX answers by button and by text, and never names a game that is not in the list", async ({ page }) => {
  await page.goto("/");
  const answer = page.locator(".answer");
  await page.getByRole("button", { name: "Quick games" }).click();
  await expect(answer.locator(".tile")).toHaveCount(3);
  await page.getByLabel("Or tell LUX in your own words").fill("tower clash please");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(answer).toContainText("Tower Clash is a good choice.");
  await page.getByLabel("Or tell LUX in your own words").fill("qwerty");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(answer).toContainText("I did not catch that.");
  await expect(answer.locator(".tile")).toHaveCount(0);
});

test("the characters change by button and turn from the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/characters");
  const stage = page.locator(".who-stage"), turn = page.getByRole("slider", { name: /Drag to turn/ });
  await page.getByRole("group", { name: "Meet the characters" }).getByRole("button", { name: /NOVA/ }).click();
  await expect(stage.getByRole("heading", { level: 3, name: "NOVA" })).toBeVisible();
  await turn.focus();
  await page.keyboard.press("ArrowRight");
  await expect(turn).toHaveValue("1");
});

test("the phone menu opens, closes with Escape, gives the focus back and leads to the pages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Menu", exact: true }), menu = page.getByRole("dialog", { name: "Menu" });
  await open.click();
  await expect(menu.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await menu.getByRole("navigation").getByRole("link", { name: "Games" }).click();
  await page.waitForURL("**/games");
  await expect(menu).toBeHidden();
});

test("motion can be paused and stays paused, and the language link keeps the page", async ({ page }) => {
  await page.goto("/about");
  const head = page.locator("header.head");
  await head.getByRole("button", { name: "Pause motion" }).click();
  await page.reload();
  await expect(head.getByRole("button", { name: "Play motion" })).toBeVisible();
  await head.getByRole("link", { name: "العربية" }).click();
  await page.waitForURL("**/ar/about");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("a wrong address on the website has a heading and a way back", async ({ page }) => {
  expect((await page.goto("/games/no-such-game"))!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page took a wrong turn.");
  await page.getByRole("main").getByRole("link", { name: "All games" }).click();
  await page.waitForURL("**/games");
});

test("a copy that is not public yet tells search engines to stay out", async ({ request, page }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
  expect((await page.goto("/"))!.headers()["x-robots-tag"]).toContain("noindex");
});

test("the first screen stays inside its limits: pictures, program size, no jumping", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const got: { url: string; type: string; kb: number; at: number }[] = [], t0 = Date.now();
  page.on("requestfinished", async (r) => { const s = await r.sizes().catch(() => null); if (s) got.push({ url: new URL(r.url()).pathname, type: r.resourceType(), kb: s.responseBodySize / 1024, at: Date.now() - t0 }); });
  await page.addInitScript(() => { const w = window as unknown as { cls: number; lcp: number }; w.cls = 0; w.lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); new PerformanceObserver((l) => { w.lcp = l.getEntries().at(-1)!.startTime; }).observe({ type: "largest-contentful-paint", buffered: true }); });
  await page.goto("/", { waitUntil: "load" });
  const atLoad = Date.now() - t0, early = got.filter((x) => x.at <= atLoad + 50), sum = (type: string) => Math.round(early.filter((x) => x.type === type).reduce((n, x) => n + x.kb, 0));
  await page.waitForTimeout(3000);
  const { cls, lcp } = await page.evaluate(() => { const w = window as unknown as { cls: number; lcp: number }; return { cls: w.cls, lcp: w.lcp }; });
  console.log(`      pictures ${sum("image")} KB, program ${sum("script")} KB, layout shift ${cls.toFixed(3)}, largest picture after ${Math.round(lcp)} ms`);
  expect(sum("image")).toBeLessThanOrEqual(600);
  expect(sum("script")).toBeLessThanOrEqual(200);
  expect(cls).toBeLessThan(0.1);
  expect(lcp).toBeLessThan(2500);
});
