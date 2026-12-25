import type { Browser, BrowserContext, Page } from "@playwright/test";
export const WEB = process.env.E2E_WEB!, API = process.env.E2E_API!, ADMIN = process.env.E2E_ADMIN!;
/** Signs in through the real API with a local demo account. The accounts come from the seed file, never from here. */
export async function signIn(ctx: BrowserContext, label: string, admin = false) {
  const list = (await (await ctx.request.get(`${API}/auth/local/demo-accounts`)).json()) as { email: string; password: string; label: string }[];
  const a = list.find((x) => x.label.includes(label))!;
  const origin = admin ? ADMIN : WEB;
  const r = await ctx.request.post(`${origin}/api/${admin ? "admin/auth/login" : "auth/login"}`, { headers: { "x-lush-client": "e2e", origin }, data: { email: a.email, password: a.password } });
  if (!r.ok()) throw new Error(`sign-in failed: ${await r.text()}`);
}
export async function player(browser: Browser, label: string): Promise<Page> { const ctx = await browser.newContext(); await signIn(ctx, label); return ctx.newPage(); }
export function watch(page: Page) { const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/status of 4\d\d/.test(m.text())) errors.push(m.text()); }); return errors; }
