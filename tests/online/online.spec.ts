import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page, type WebSocketRoute } from "@playwright/test";
import { totp } from "../../apps/api/src/auth/crypto";

const WEB = process.env.ONLINE_WEB!, ADMIN = process.env.ONLINE_ADMIN!, API = process.env.ONLINE_API!, SECRET = process.env.ONLINE_SECRET!;
const PW: Record<string, string> = { demo_boss: process.env.ONLINE_BOSS!, player_one: process.env.ONLINE_ONE!, player_two: process.env.ONLINE_TWO! };
const cell = (p: Page, r: number, c: number) => p.getByRole("button", { name: new RegExp(`Row ${r}, column ${c}:`) });
const code = (key: string, ahead = 0) => totp(key, Math.floor(Date.now() / 30_000) + ahead);
/** In both themes: no fault against WCAG 2.2 A and AA, and nothing to scroll sideways on a small phone. */
async function sound(page: Page) {
  const size = page.viewportSize()!;
  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => { document.documentElement.classList.remove("light", "dark"); document.documentElement.classList.add(t); }, theme); await page.waitForTimeout(300);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.setViewportSize(size);
}
/** Signs in on the page itself, like a person. `ip` stands for the address that Vercel writes. */
async function signIn(browser: Browser, name: string, ip: string) {
  const ctx = await browser.newContext({ baseURL: WEB, extraHTTPHeaders: { "x-forwarded-for": ip } }), page = await ctx.newPage();
  await page.goto("/login");
  await expect(page.getByText("LushDemo2026")).toHaveCount(0);
  await page.getByLabel("Email").fill(`${name}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(PW[name]!);
  await page.locator("main").getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("link", { name: "Enter the Arena" }).first()).toBeVisible();
  return page;
}

test("two players finish a match although the live server never sees their sign-in", async ({ browser }) => {
  const host = await signIn(browser, "player_one", "198.51.100.1"), guest = await signIn(browser, "player_two", "198.51.100.2");
  expect(await host.context().cookies(API)).toEqual([]); // the whole point: no cookie for that address
  const tickets: string[] = [], lines: WebSocketRoute[] = [];
  await host.routeWebSocket(/:4200\//, (ws) => { ws.connectToServer(); lines.push(ws); });
  host.on("response", (r) => { if (r.url().endsWith("/live-ticket")) void r.json().then((x) => tickets.push(x.ticket)); });
  await host.goto("/multiplayer?game=xo-clash");
  await host.getByRole("button", { name: "Create room" }).click();
  await host.waitForURL(/\/room\/[A-Z2-9]{6}/);
  await guest.goto("/multiplayer");
  await guest.getByLabel("Room code").fill(host.url().slice(-6));
  await guest.getByRole("button", { name: "Join", exact: true }).first().click();
  await guest.getByRole("button", { name: "I’m ready" }).click();
  await host.getByRole("button", { name: "Start match" }).click();
  await expect(async () => expect((await Promise.all([host, guest].map((p) => p.getByText("Your turn", { exact: true }).count()))).reduce((a, b) => a + b)).toBe(1)).toPass({ timeout: 15_000 });
  const x = (await host.getByText("Your turn", { exact: true }).count()) ? host : guest, o = x === host ? guest : host;
  await cell(x, 1, 1).click();
  await expect(o.getByText("Your turn", { exact: true })).toBeVisible();
  // The connection breaks in the middle of the match. It comes back alone, with a new ticket, in the same seat.
  const before = tickets.length;
  await lines.at(-1)!.close();
  await expect.poll(() => tickets.length, { timeout: 15_000 }).toBeGreaterThan(before);
  expect(new Set(tickets).size).toBe(tickets.length);
  for (const [p, r, c] of [[o, 2, 1], [x, 1, 2], [o, 2, 2], [x, 1, 3]] as const) { await expect(p.getByText("Your turn", { exact: true })).toBeVisible(); await cell(p, r, c).click(); }
  await expect(x.getByText("You won")).toBeVisible();
  await expect(o.getByText("You lost")).toBeVisible();
});

test("a guest may watch a public room, and is asked to sign in for anything else", async ({ browser, page }) => {
  const host = await signIn(browser, "player_one", "198.51.100.3");
  await host.goto("/multiplayer?game=xo-clash");
  await host.getByRole("button", { name: "Create room" }).click();
  await host.waitForURL(/\/room\/[A-Z2-9]{6}/);
  await expect(host.getByRole("button", { name: "Start match" })).toBeVisible();
  await page.goto(`/room/${host.url().slice(-6)}?watch=1`);
  await expect(page.getByText("player_one").first()).toBeVisible();
  await page.goto(`/room/${host.url().slice(-6)}`);
  await expect(page.locator("main").getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  await host.getByRole("button", { name: "Leave", exact: true }).click();
});

test("the API answers the websites only, and nothing for local use is left on", async ({ request }) => {
  expect((await request.get(`${API}/content/status`)).status()).toBe(200);
  for (const path of ["/games", "/auth/me", "/docs", "/auth/local/mailbox", "/auth/local/demo-accounts"]) expect((await request.get(`${API}${path}`)).status(), path).toBe(403);
  expect((await request.get(`${API}/games`, { headers: { "x-lush-visitor-key": "guess" } })).status()).toBe(403);
  expect((await request.get(`${WEB}/api/games`)).status()).toBe(200);
  expect((await request.get(`${WEB}/api/games`)).headers()["cache-control"]).toBe("private, no-store");
  for (const site of [WEB, ADMIN]) for (const path of ["/api/auth/local/mailbox", "/api/auth/local/demo-accounts", "/api/docs"]) expect((await request.get(`${site}${path}`)).status(), path).toBe(404);
  // The staff sign-in is reachable through the portal only.
  for (const path of ["/api/admin/health", "/api/ADMIN/health", "/api//admin/health", "/api/%61dmin/health"]) expect((await request.get(`${WEB}${path}`)).status(), path).toBe(404);
  expect((await request.get(`${ADMIN}/api/admin/health`)).status()).toBe(401);
  const r = await request.post(`${WEB}/api/auth/register`, { headers: { "x-lush-client": "web", origin: WEB }, data: { email: "stranger@example.com", password: "a stranger 77", username: "stranger", displayName: "Stranger", country: "AE", dateOfBirth: "1995-04-02", acceptTerms: true, acceptPrivacy: true } });
  expect((await r.json()).code).toBe("registrationClosed");
});

// Works once for each start of the API: afterwards the account has its app, and the portal asks for a code instead.
test("staff connect an authenticator app first, then see each visitor's own address", async ({ browser, request }, info) => {
  // Somebody fails to sign in and claims to be another address in our own headers.
  await request.post(`${WEB}/api/auth/login`, { headers: { "x-lush-client": "web", origin: WEB, "x-forwarded-for": "198.51.100.77", "x-lush-visitor": "10.9.9.9", "x-lush-visitor-key": "guess" }, data: { email: "demo_boss@example.com", password: "wrong" } });
  const ctx = await browser.newContext({ baseURL: ADMIN, viewport: { width: 1440, height: 900 } }), page = await ctx.newPage();
  const enter = async (p: Page) => { await p.goto("/login"); await p.getByLabel("Email").fill("demo_boss@example.com"); await p.getByLabel("Password").fill(PW.demo_boss!); await p.getByRole("button", { name: "Sign in" }).click(); };
  await enter(page);
  await expect(page.getByRole("heading", { name: "Connect your phone" })).toBeVisible();
  await expect(page.getByTitle("QR code for your authenticator app").or(page.locator("svg", { has: page.locator("title", { hasText: "QR code" }) })).first()).toBeVisible();
  await page.screenshot({ path: info.outputPath("setup.png") });
  await sound(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: info.outputPath("setup-phone.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  const key = (await page.locator("form code").innerText()).trim();
  const field = page.getByLabel("Code that the app shows now");
  await field.fill(code(key, 40)); await page.getByRole("button", { name: "Connect and sign in" }).click();
  await expect(page.locator("form [role=alert]")).toHaveText("That code is not right.");
  const used = code(key, -1);
  await field.fill(used); await page.getByRole("button", { name: "Connect and sign in" }).click();
  await page.waitForURL(`${ADMIN}/`);
  await page.goto("/security");
  await expect(page.getByRole("cell", { name: "198.51.100.77" }).first()).toBeVisible();
  await expect(page.getByText("10.9.9.9")).toHaveCount(0);
  await page.goto("/employees");
  await expect(page.getByRole("cell", { name: "demo_boss" }).first()).toBeVisible();
  await page.screenshot({ path: info.outputPath("employees.png") });
  // The next sign-in asks for a code and shows no key any more. The code from before does not work twice.
  const again = await (await browser.newContext({ baseURL: ADMIN, viewport: { width: 1440, height: 900 } })).newPage();
  await enter(again);
  await expect(again.getByLabel("6-digit code")).toBeFocused();
  await expect(again.locator("form code")).toHaveCount(0);
  await again.screenshot({ path: info.outputPath("code.png") });
  await sound(again);
  await again.getByLabel("6-digit code").fill(used); await again.getByRole("button", { name: "Confirm code" }).click();
  await expect(again.locator("form [role=alert]")).toHaveText(/used already|not right/);
  await again.getByLabel("6-digit code").fill(code(key)); await again.getByRole("button", { name: "Confirm code" }).click();
  await again.waitForURL(`${ADMIN}/`);
  // On the player site the same person cannot switch it off.
  const me = await browser.newContext({ baseURL: WEB }), p = await me.newPage();
  await p.goto("/login");
  await p.getByLabel("Email").fill("demo_boss@example.com"); await p.getByLabel("Password", { exact: true }).fill(PW.demo_boss!);
  await p.locator("main").getByRole("button", { name: "Sign in", exact: true }).click();
  await p.locator("input[autocomplete='one-time-code']").fill(code(key, 1)); await p.keyboard.press("Enter");
  await expect(p.getByRole("link", { name: "Enter the Arena" }).first()).toBeVisible();
  await p.goto("/settings/security");
  await expect(p.getByText("two-step sign-in stays on")).toBeVisible();
  await expect(p.getByRole("button", { name: "Turn off" })).toHaveCount(0);
  await p.screenshot({ path: info.outputPath("settings.png"), fullPage: true });
});

test("the shared secret never reaches a browser", async ({ browser }) => {
  const page = await signIn(browser, "player_two", "198.51.100.4"), seen: Promise<{ url: string; headers: Record<string, string>; body: Buffer | null }>[] = [];
  page.on("response", (r) => { seen.push(Promise.all([r.allHeaders().catch(() => r.headers()), r.body().catch(() => null)]).then(([headers, body]) => ({ url: r.url(), headers, body }))); }); // read at once: the browser forgets a page when it leaves it
  const paths = ["/", "/ar", "/lobby", "/games", "/leaderboards", "/multiplayer", "/settings/security", "/nothing-here", "/api/games", "/api/nothing-here"];
  const quiet = () => page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined); // pages that refresh by themselves are never quiet
  for (const url of [...paths, `${ADMIN}/login`, `${ADMIN}/api/admin/auth/me`]) { await page.goto(url); await quiet(); }
  for (const url of [...paths.map((p) => WEB + p), `${ADMIN}/login`, `${ADMIN}/api/admin/auth/me`]) { const r = await page.request.get(url, { maxRedirects: 0 }); seen.push(Promise.resolve({ url, headers: r.headers(), body: await r.body() })); }
  const all = await Promise.all(seen);
  for (const r of all) {
    expect(JSON.stringify(r.headers), r.url).not.toContain(SECRET);
    expect(Object.keys(r.headers).filter((h) => h.startsWith("x-lush") || h.startsWith("x-middleware-request")), r.url).toEqual([]);
    expect(r.body?.includes(SECRET) ?? false, r.url).toBe(false);
  }
  expect(all.filter((r) => r.body?.length).length).toBeGreaterThan(60);
  // Not in any file that the sites hand out, either.
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]));
  for (const dir of ["apps/web/.next-online/static", "apps/admin/.next-online/static", "apps/web/public"]) for (const f of files(dir)) expect(readFileSync(f).includes(SECRET), f).toBe(false);
});

test("a click while the live line is still opening is not lost", async ({ browser }) => {
  const p = await signIn(browser, "player_two", "198.51.100.9");
  let tickets = 0;
  await p.route("**/api/auth/live-ticket", async (r) => { tickets++; await new Promise((go) => setTimeout(go, 3000)); await r.continue(); }); // a slow server
  await p.goto("/multiplayer?game=xo-clash");
  await expect.poll(() => tickets).toBe(1);
  await p.getByRole("button", { name: "Create room" }).click();
  await p.waitForURL(/\/room\/[A-Z2-9]{6}/, { timeout: 20_000 });
  expect(tickets).toBe(1); // one line, one ticket
  await p.getByRole("button", { name: "Leave", exact: true }).click();
});
