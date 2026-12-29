import { expect, test } from "@playwright/test";

/** A free host lets the API rest when nobody plays. Visitors are told, and the page opens by itself afterwards. */
const host = (order: "wait" | "page" | "awake") => fetch(`${process.env.ONLINE_HOST}/__host/${order}`);
test.afterEach(async () => { await host("awake"); });

test("home page: tells the visitor that the server is starting, then fills itself", async ({ page }) => {
  await host("wait");
  const since = Date.now();
  await page.goto("/");
  expect(Date.now() - since).toBeLessThan(15_000); // it doesn't wait for the server
  const notice = page.getByRole("status").filter({ hasText: "The game server is starting." });
  await expect(notice).toBeVisible();
  await expect(page.locator("h1").first()).toBeVisible();
  await host("awake");
  await expect(notice).toBeHidden({ timeout: 45_000 });
  await expect(page.getByText("NEXORA HUNT").first()).toBeAttached();
});
test("an introduction in Arabic: the host answers with a page of its own", async ({ page }) => {
  await host("page");
  await page.goto("/ar/games/nexora-hunt");
  await expect(page.getByRole("status").filter({ hasText: "يجري تشغيل خادم الألعاب" })).toBeVisible();
  await host("awake");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("نيكسورا هنت", { timeout: 45_000 });
  await expect(page.locator(".waking")).toHaveCount(0);
});
test("portal: the same notice, and none when all is well", async ({ page }) => {
  await host("wait");
  await page.goto(`${process.env.ONLINE_ADMIN}/login`);
  await expect(page.getByText("The server is starting.")).toBeVisible({ timeout: 15_000 });
  await host("awake");
  await expect(page.locator(".waking")).toHaveCount(0, { timeout: 45_000 });
  await expect(page.getByLabel(/email/i).first()).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.locator(".waking")).toHaveCount(0);
});
