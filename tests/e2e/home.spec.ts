import { expect, test } from "@playwright/test";
import { watch } from "./helpers";

test("the home page filters by category, keeps the choice in the address, and its arrows work from the keyboard", async ({ page }) => {
  const errors = watch(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const now = page.getByRole("region", { name: "Play now" }), bar = page.getByRole("group", { name: "Categories" });
  await expect(now.getByRole("article")).toHaveCount(6);
  await bar.getByRole("button", { name: "Puzzle" }).click();
  await expect(page).toHaveURL(/\?category=puzzle$/);
  await expect(now.getByRole("article")).toHaveCount(2);
  await now.getByRole("link", { name: /Block Battle/i }).first().click();
  await expect(page).toHaveURL(/\/games\/block-battle/);
  await page.goBack();
  await expect(bar.getByRole("button", { name: "Puzzle" })).toHaveAttribute("aria-pressed", "true");
  await bar.getByRole("button", { name: "Racing" }).click();
  await expect(page.getByText("No games in this category yet.")).toBeVisible();
  await bar.getByRole("button", { name: "All" }).click();

  // An arrow that switches itself off hands the focus to the other one.
  const soon = page.getByRole("region", { name: "Coming to LUSH ARENA" }), on = soon.getByRole("button", { name: /forward/ }), back = soon.getByRole("button", { name: /back/ });
  await expect(back).toBeDisabled();
  await on.focus();
  await expect(async () => { await page.keyboard.press("Enter"); await expect(on).toBeDisabled({ timeout: 700 }); }).toPass();
  await expect(back).toBeEnabled();
  expect(errors).toEqual([]);
});

test("the phone bar shows every label in full in both languages, and its menu opens", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const cutOff = () => page.locator("nav.fixed li").evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
  await page.goto("/");
  expect(await cutOff()).toEqual([]);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Leaderboards" })).toBeVisible();
  await page.goto("/ar");
  await expect(page.getByRole("button", { name: "القائمة", exact: true })).toBeVisible();
  expect(await cutOff()).toEqual([]);
});
