// Starts every game, sends real input and takes a picture mid-game and at the end.
import { chromium } from "@playwright/test";
const WEB = process.env.E2E_WEB ?? "http://localhost:3100", API = process.env.E2E_API ?? "http://localhost:4100"; // the throwaway copy, never your real data
const [out, theme = "dark", w = "1280", who = "elite"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await browser.newContext({ viewport: { width: +w, height: 900 }, colorScheme: theme });
await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
if (who !== "-") { const a = (await (await ctx.request.get(`${API}/auth/local/demo-accounts`)).json()).find((x) => x.label.toLowerCase().includes(who)); await ctx.request.post(`${WEB}/api/auth/login`, { headers: { "x-lush-client": "web", origin: WEB }, data: { email: a.email, password: a.password } }); }
const run = async (id, during) => {
  const page = await ctx.newPage(); const errs = [];
  page.on("response", async (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${(await r.text().catch(() => "")).slice(0, 300)}`); });
  page.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 300))); page.on("pageerror", (e) => errs.push(`page error: ${e.message}`));
  await page.goto(`${WEB}/play/${id}`); await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Start" }).click();
  await page.waitForTimeout(4200);
  await during(page);
  await page.screenshot({ path: `${out}/play-${id}.png` });
  const done = await page.getByRole("button", { name: "Play again" }).waitFor({ timeout: 130_000 }).then(() => true, () => false);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/done-${id}.png` });
  const saved = await page.getByText("Checked by the server").count();
  console.log(id, done ? "finished" : "DID NOT FINISH", saved ? "verified" : "NOT VERIFIED", [...new Set(errs)].join(" | "));
  await page.close();
};
const only = process.argv[6];
const games = {
  "xo-clash": async (p) => { for (let i = 0; i < 9; i++) { const c = p.locator('[role=group] button:not([disabled]), [role=grid] button:not([disabled])').filter({ hasNotText: /Start/ }).first(); if (await c.count().catch(() => 0)) await c.click({ timeout: 1500 }).catch(() => null); await p.waitForTimeout(900); if (i === 1) await p.screenshot({ path: `${out}/play-xo-mid.png` }); } },
  "memory-clash": async (p) => { for (let i = 0; i < 6; i++) { await p.keyboard.press("Enter"); await p.waitForTimeout(200); await p.keyboard.press("ArrowRight"); if (i === 1) await p.screenshot({ path: `${out}/play-memory-mid.png` }); await p.waitForTimeout(150); await p.keyboard.press("Enter"); await p.waitForTimeout(i === 5 ? 200 : 1000); await p.keyboard.press("ArrowRight"); } },
  "reflex-battle": async (p) => { for (let i = 0; i < 30; i++) { const lit = p.getByRole("button", { name: /gold\. Tap now/ }); if (await lit.count()) { await p.screenshot({ path: `${out}/play-reflex-lit.png` }); await lit.first().click({ timeout: 600 }).catch(() => null); } await p.waitForTimeout(60); } },
  "tower-clash": async (p) => { for (let i = 0; i < 6; i++) { await p.keyboard.press("Space"); await p.waitForTimeout(1700); } },
  "basket-clash": async (p) => { for (let i = 0; i < 4; i++) { await p.keyboard.press("ArrowUp"); await p.keyboard.press("Space"); await p.waitForTimeout(700); } },
  "block-battle": async (p) => { for (let i = 0; i < 8; i++) { for (let k = 0; k < i % 5; k++) await p.keyboard.press(i % 2 ? "ArrowLeft" : "ArrowRight"); await p.keyboard.press("Space"); await p.waitForTimeout(500); } },
};
await Promise.all(Object.entries(games).filter(([k]) => !only || only === k).map(([k, f]) => run(k, f).catch((e) => console.log(k, "FAILED", e.message.slice(0, 300)))));
await browser.close();
