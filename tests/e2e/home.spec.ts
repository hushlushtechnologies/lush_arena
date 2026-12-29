import { expect, test } from "@playwright/test";
import { watch } from "./helpers";

test("the lobby filters by category, keeps the choice in the address, and its arrows work from the keyboard", async ({ page }) => {
  const errors = watch(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lobby");
  const now = page.getByRole("region", { name: "Play now" }), bar = page.getByRole("group", { name: "Categories" });
  await expect(now.getByRole("article")).toHaveCount(6);
  await bar.getByRole("button", { name: "Puzzle" }).click();
  await expect(page).toHaveURL(/\?category=puzzle$/);
  await expect(now.getByRole("article")).toHaveCount(2);
  await now.getByRole("link", { name: /Block Battle/i }).first().click();
  await expect(page).toHaveURL(/\/lobby\/games\/block-battle/);
  await page.goBack();
  await expect(bar.getByRole("button", { name: "Puzzle" })).toHaveAttribute("aria-pressed", "true");
  await bar.getByRole("button", { name: "Racing" }).click();
  await expect(page.getByText("No games in this category yet.")).toBeVisible();
  await bar.getByRole("button", { name: "All" }).click();

  // An arrow that switches itself off hands the focus to the other one.
  const soon = page.getByRole("region", { name: "Coming to Nexora Gaming" }), on = soon.getByRole("button", { name: /forward/ }), back = soon.getByRole("button", { name: /back/ });
  await expect(back).toBeDisabled();
  await on.focus();
  await expect(async () => { await page.keyboard.press("Enter"); await expect(on).toBeDisabled({ timeout: 700 }); }).toPass();
  await expect(back).toBeEnabled();
  expect(errors).toEqual([]);
});

test("the phone bar shows every label in full in both languages, and its menu opens", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const cutOff = () => page.locator("nav.fixed li").evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
  await page.goto("/lobby");
  expect(await cutOff()).toEqual([]);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Leaderboards" })).toBeVisible();
  await page.goto("/ar/lobby");
  await expect(page.getByRole("button", { name: "القائمة", exact: true })).toBeVisible();
  expect(await cutOff()).toEqual([]);
});

test("every game has its own cover, and the picture of a campaign stands beside the words in both languages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lobby");
  // All 19 games: no cover falls back to the line drawing.
  const covers = page.locator("[data-lobby] article");
  await expect(covers).toHaveCount(19);
  expect(await covers.evaluateAll((l) => l.filter((e) => !e.querySelector("img")).map((e) => e.textContent))).toEqual([]);
  // The person stands at the end of the line: on the right in English, on the left in Arabic, never mirrored.
  for (const [at, side] of [["/lobby", 1], ["/ar/lobby", -1]] as const) for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(at);
    const card = page.locator('main a[href$="/lobby/games/nexora-hunt"]:has(h2, h3, p):has(img[src*="p-hunt"]):has(img[src*="f-raiden"])').last(), person = card.locator('img[src*="f-raiden"]');
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => person.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
    const [c, p] = [(await card.boundingBox())!, (await person.boundingBox())!];
    expect(Math.sign(p.x + p.width / 2 - (c.x + c.width / 2)), `${at} at ${width}`).toBe(side);
    expect(await person.evaluate((e) => getComputedStyle(e).scale + getComputedStyle(e).transform)).toBe("nonenone");
  }
});
