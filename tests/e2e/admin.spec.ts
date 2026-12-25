import { expect, test } from "@playwright/test";
import { ADMIN, signIn, watch } from "./helpers";
test.use({ baseURL: ADMIN });

test("Super Admin filters, edits, adjusts with a reason, exports, and the audit log records it", async ({ page, context }) => {
  const errors = watch(page);
  await signIn(context, "Super Admin", true);
  await page.goto("/users");
  await page.getByLabel("Search Users").fill("layla");
  await expect(page.getByRole("table").getByText(/layla/i).first()).toBeVisible();
  await page.goto("/users");
  await page.getByRole("button", { name: "Plan", exact: true }).first().click();
  await page.getByRole("menuitemcheckbox", { name: "Elite" }).click();
  await expect(page).toHaveURL(/f_plan=elite/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("cell", { name: "Free", exact: true })).toHaveCount(0);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/lush-arena-users-.*\.csv/);

  await page.goto("/expenses");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Fill this in.").first()).toBeVisible();
  await page.getByLabel("Date", { exact: true }).fill("2026-12-01");
  await page.getByLabel("Category", { exact: true }).selectOption("hosting");
  await page.getByLabel(/^Description/).fill("End-to-end test entry");
  await page.getByLabel(/^Amount/).fill("12.50");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.getByLabel("Search Expenses").fill("End-to-end test entry");
  await page.getByRole("row", { name: /End-to-end test entry/ }).getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Deleted", { exact: true })).toBeVisible();

  await page.goto("/wallets");
  await page.getByRole("button", { name: "Row actions" }).first().click();
  await page.getByRole("menuitem", { name: "Adjust points" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Points to/).fill("5");
  await dialog.getByRole("button", { name: "Adjust points" }).click();
  await expect(dialog.getByRole("alert")).toContainText("reason");
  await dialog.getByLabel("Reason").fill("End-to-end check");
  await dialog.getByRole("button", { name: "Adjust points" }).click();
  await expect(dialog).toBeHidden();
  await page.goto("/audit");
  await expect(page.getByText("End-to-end check").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("support staff answer a ticket but cannot reach finance", async ({ page, context }) => {
  await signIn(context, "Support", true);
  await page.goto("/support");
  await expect(page.getByRole("link", { name: "Profit and loss" })).toHaveCount(0);
  await page.getByRole("button", { name: "1002" }).click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Reply" }).fill("Thanks, we are looking into the sound.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByRole("dialog").getByText("Thanks, we are looking into the sound.").first()).toBeVisible();
  await page.goto("/pnl");
  await expect(page.getByText(/Your role can’t open/)).toBeVisible();
  expect((await context.request.get(`${ADMIN}/api/admin/analytics/pnl`)).status()).toBe(403); // the server refuses too
});

test("a player account cannot sign in to the portal", async ({ context }) => { await expect(signIn(context, "Plus", true)).rejects.toThrow(); });

test("role permissions save and can be undone", async ({ page, context }) => {
  await signIn(context, "Super Admin", true);
  await page.goto("/roles");
  await page.getByRole("button", { name: /^Content Manager/ }).click();
  const box = page.getByRole("checkbox", { name: "Partners: export" });
  const before = await box.getAttribute("aria-checked");
  for (const want of [before === "true" ? "false" : "true", before]) { await box.click(); await page.getByRole("button", { name: "Save changes" }).click(); await expect(page.getByText("Content Manager saved").first()).toBeVisible(); await page.reload(); await page.getByRole("button", { name: /^Content Manager/ }).click(); await expect(box).toHaveAttribute("aria-checked", want!); }
});
