// Screenshots pages at given widths and reports overflow, console errors and broken text.
// node tests/tools/shots.mjs <outDir> <base> <widths> <theme> <locale> <account|-> path...
import { chromium } from "@playwright/test";
const API = process.env.E2E_API ?? "http://localhost:4100"; // the throwaway copy, never your real data
const [out, base, widths, theme, locale, who, ...paths] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge" });
for (const w of widths.split(",").map(Number)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, colorScheme: theme, deviceScaleFactor: 1, hasTouch: w < 1024, reducedMotion: "reduce" });
  await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
  const page = await ctx.newPage();
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 300)}`));
  if (who !== "-") {
    const list = await (await ctx.request.get(`${API}/auth/local/demo-accounts`)).json();
    const a = list.find((x) => x.label.toLowerCase().includes(who));
    const admin = base.endsWith("3001");
    const r = await ctx.request.post(`${base}/api/${admin ? "admin/auth/login" : "auth/login"}`, { headers: { "x-lush-client": "web", origin: base }, data: { email: a.email, password: a.password } });
    if (!r.ok()) problems.push(`login ${r.status()} ${await r.text()}`);
  }
  for (const p of paths) {
    problems.length = 0;
    await page.goto(`${base}${locale === "ar" ? "/ar" : ""}${p}`, { waitUntil: "load" });
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => null);
    await page.addStyleTag({ content: "*{content-visibility:visible!important}" });
    await page.waitForTimeout(400);
    const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.documentElement.scrollHeight, missing: (document.body.innerText.match(/\b[a-z]+\.[a-z]+[A-Za-z.]*\b(?=\s|$)/g) ?? []).filter((x) => !/example|com$/.test(x)).slice(0, 5) }));
    const name = `${p.replace(/[^\w]+/g, "_") || "_"}-${w}-${theme}-${locale}`;
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: o.h < 6000 });
    console.log(`${name}  h=${o.h}${o.sw > o.cw ? `  OVERFLOW ${o.sw}>${o.cw}` : ""}${o.missing.length ? `  keys? ${o.missing}` : ""}${problems.length ? `\n   ${[...new Set(problems)].join("\n   ")}` : ""}`);
  }
  await ctx.close();
}
await browser.close();
