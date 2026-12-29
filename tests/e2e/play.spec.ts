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
  await page.goto("/lobby/games/nexora-hunt");
  await expect(page.getByRole("main").getByText(/In development/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Play solo|Play now/ })).toHaveCount(0);
});
test("language and theme persist, and Arabic is right to left", async ({ page }) => {
  await page.goto("/ar/lobby/games");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});
test("a wrong address has a main heading and a way back", async ({ page }) => {
  await page.goto("/lobby/games/no-such-game");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We could not find that page");
  await page.getByRole("main").getByRole("link", { name: "Browse games" }).click();
  await page.waitForURL("**/lobby/games");
});
test("sound switches are kept on the device, and leaving a round asks first", async ({ page }) => {
  await page.goto("/play/xo-clash");
  await page.getByRole("button", { name: "Sound settings" }).click();
  await page.getByRole("menuitemcheckbox", { name: "All sound" }).click();
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByRole("button", { name: "Sound settings" }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: "All sound" })).not.toBeChecked();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: /Row 1, column 1/ })).toBeEnabled({ timeout: 15_000 });
  await page.getByRole("button", { name: "Leave", exact: true }).click();
  await page.getByRole("button", { name: "Keep playing" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Leave", exact: true }).click();
  await page.getByRole("button", { name: "Leave the round" }).click();
  await page.waitForURL("**/lobby/games/xo-clash");
});
