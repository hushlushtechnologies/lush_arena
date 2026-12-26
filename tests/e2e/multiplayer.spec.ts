import { expect, test, type Page } from "@playwright/test";
import { player, watch } from "./helpers";
const cell = (p: Page, r: number, c: number) => p.getByRole("button", { name: new RegExp(`Row ${r}, column ${c}:`) });

test("two players finish XO Clash in a private room, then ask for a rematch", async ({ browser }) => {
  const host = await player(browser, "Plus"), guest = await player(browser, "Free");
  const errors = [...watch(host), ...watch(guest)];
  await host.goto("/multiplayer?game=xo-clash");
  await host.locator("label", { hasText: /^Private/ }).click();
  await host.getByRole("button", { name: "Create room" }).click();
  await host.waitForURL(/\/room\/[A-Z2-9]{6}/);
  const code = host.url().slice(-6);
  await guest.goto("/multiplayer");
  await guest.getByLabel("Room code").fill(code);
  await guest.getByRole("button", { name: "Join", exact: true }).first().click();
  await guest.getByRole("button", { name: "I’m ready" }).click();
  await guest.getByLabel("Message").fill("hello there");
  await guest.keyboard.press("Enter");
  await expect(host.getByText("hello there")).toBeVisible();
  await host.getByRole("button", { name: "Start match" }).click();
  await expect(host.getByRole("group", { name: "Board" }).or(host.getByRole("grid", { name: "Board" }))).toBeVisible();
  // Whoever is X takes the top row; the other player fills the middle.
  await expect(async () => expect((await Promise.all([host, guest].map((p) => p.getByText("Your turn", { exact: true }).count()))).reduce((a, b) => a + b)).toBe(1)).toPass({ timeout: 15_000 });
  const x = (await host.getByText("Your turn", { exact: true }).count()) ? host : guest, o = x === host ? guest : host;
  for (const [p, r, c] of [[x, 1, 1], [o, 2, 1], [x, 1, 2], [o, 2, 2], [x, 1, 3]] as const) { await expect(p.getByText("Your turn", { exact: true })).toBeVisible(); await cell(p, r, c).click(); }
  await expect(x.getByText("You won")).toBeVisible();
  await expect(o.getByText("You lost")).toBeVisible();
  await x.getByRole("button", { name: "Rematch" }).click();
  await expect(o.getByText("Wants a rematch")).toBeVisible();
  await o.getByRole("button", { name: "Rematch" }).click();
  await expect(o.getByText("Your turn", { exact: true }).or(o.getByText(/^\w+ to move$/))).toBeVisible({ timeout: 15_000 });
  // Leaving a running match asks first, and staying keeps it going.
  await x.getByRole("button", { name: "Leave", exact: true }).click();
  await x.getByRole("button", { name: "Keep playing" }).click();
  await expect(x.getByRole("dialog")).toHaveCount(0);
  await x.getByRole("button", { name: "Leave", exact: true }).click();
  await x.getByRole("button", { name: "Forfeit and leave" }).click();
  await expect(o.getByText("You won")).toBeVisible();
  expect(errors).toEqual([]);
});

test("quick match pairs two players on the same Reflex Battle game and survives a reload", async ({ browser }) => {
  const a = await player(browser, "Plus"), b = await player(browser, "Free");
  for (const p of [a, b]) { await p.goto("/multiplayer?game=reflex-battle"); await p.getByRole("button", { name: "Find a match" }).click(); }
  await Promise.all([a, b].map((p) => p.waitForURL(/\/room\//)));
  await expect(a.getByRole("group", { name: "Pads" })).toBeVisible({ timeout: 15_000 });
  await a.waitForTimeout(5000);
  await a.reload();
  await expect(a.getByRole("group", { name: "Pads" })).toBeVisible({ timeout: 15_000 });
  await expect(a.getByText(/You (won|lost)|^Draw$/).first()).toBeVisible({ timeout: 90_000 });
  await expect(b.getByText(/You (won|lost)|^Draw$/).first()).toBeVisible();
});
