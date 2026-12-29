import { expect, test, type Page } from "@playwright/test";

/** STAFF_TWO_STEP=optional and EMAIL_CODE=optional in online mode: what someone in management meets during a review. */
const WEB = process.env.ONLINE_WEB!, ADMIN = process.env.ONLINE_ADMIN!, BOSS = process.env.ONLINE_BOSS!;
const enter = async (p: Page) => { await p.goto(`${ADMIN}/login`); await p.getByLabel("Email").fill("demo_boss@example.com"); await p.getByLabel("Password").fill(BOSS); await p.getByRole("button", { name: "Sign in" }).click(); await p.waitForURL(`${ADMIN}/`); };

test("staff open the portal with a password, and it says that the codes are optional", async ({ browser }, info) => {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await enter(page);
  await page.goto(`${ADMIN}/health`);
  for (const name of ["Authenticator code for staff", "Email code before rooms"]) await expect(page.getByText(name).locator("xpath=ancestor::*[contains(., 'Optional')][1]")).toBeVisible();
  await page.screenshot({ path: info.outputPath("health.png") });
});

test("the staff sign-in does not work through the website, not even with the right password", async ({ request }) => {
  const send = (site: string) => request.post(`${site}/api/admin/auth/login`, { headers: { "x-lush-client": "admin", origin: site }, data: { email: "demo_boss@example.com", password: BOSS } });
  expect((await send(WEB)).status()).toBe(404);
  expect((await send(ADMIN)).status()).toBe(200);
});

test("a new player goes straight to the lobby and can open a room", async ({ browser, page }, info) => {
  const boss = await (await browser.newContext()).newPage();
  await enter(boss); // the demo command closes registration, so it is opened here first
  expect((await boss.request.put(`${ADMIN}/api/admin/settings/registration_open`, { headers: { "x-lush-client": "admin", origin: ADMIN }, data: { value: true } })).status()).toBe(200);
  await page.goto(`${WEB}/register`);
  const form = page.locator("main form");
  await form.getByLabel("Email", { exact: true }).fill("reviewer@example.com");
  await form.getByLabel(/shown|display/i).first().fill("Reviewer");
  await form.getByLabel(/username/i).first().fill("reviewer_one");
  await form.locator("input[autocomplete='new-password']").fill("a long walk 2026");
  await form.locator("input[type=date]").fill("1990-04-12");
  await form.getByRole("checkbox").nth(0).click(); await form.getByRole("checkbox").nth(1).click();
  await form.locator("button[type=submit]").click();
  await page.waitForURL(`${WEB}/lobby`);
  await expect(page.locator("h1#hero")).toBeVisible(); await expect(page.locator("a[href='/friends']").nth(1)).toBeVisible(); // the first steps are there, so the page is complete
  await expect(page.locator("a[href='/verify']")).toHaveCount(0); // nobody is sent to a code that never arrives
  await page.screenshot({ path: info.outputPath("lobby.png") });
  await page.goto(`${WEB}/multiplayer?game=xo-clash`);
  await page.getByRole("button", { name: "Create room" }).click();
  await page.waitForURL(/\/room\/[A-Z2-9]{6}/);
  await page.getByRole("button", { name: "Leave", exact: true }).click();
  await page.goto(`${WEB}/settings/security`);
  await expect(page.getByText("Verified", { exact: true })).toHaveCount(0); // the address is not called confirmed
});
