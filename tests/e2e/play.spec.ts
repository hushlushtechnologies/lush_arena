import { expect, test } from "@playwright/test";
import { signIn, watch } from "./helpers";
test("a guest can practise, and a signed-in result is checked by the server and appears in recent games", async ({ page, context }) => {
  const errors = watch(page);
  const solo = async () => { await page.goto("/play/xo-clash"); await page.getByRole("button", { name: "Start" }).click(); const again = page.getByRole("button", { name: "Play again" }); const free = page.getByRole("button", { name: /Row \d, column \d: empty/i }); for (let i = 0; i < 400 && !(await again.isVisible()); i++) { await free.and(page.locator(":enabled")).first().click({ timeout: 400 }).catch(() => null); await page.waitForTimeout(120); } await expect(again).toBeVisible(); };
  await solo();
  await signIn(context, "Free");
  await solo();
  await expect(page.getByText("Checked by the server")).toBeVisible();
  await page.goto("/recent");
  await expect(page.getByRole("main").getByText("XO Clash").first()).toBeVisible();
  expect(errors).toEqual([]);
});
test("coming-soon games explain themselves and cannot be started", async ({ page }) => {
  await page.goto("/games/lush-hunt");
  await expect(page.getByText(/Coming soon/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Play solo|Play now/ })).toHaveCount(0);
});
test("language and theme persist, and Arabic is right to left", async ({ page }) => {
  await page.goto("/ar/games");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});
