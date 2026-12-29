import { expect, test } from "@playwright/test";
import { ADMIN, API, signIn, watch } from "./helpers";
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
  expect((await download).suggestedFilename()).toMatch(/nexora-gaming-users-.*\.csv/);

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
  await page.goto("/"); // this role may not open the dashboard, so it starts at its first module
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await page.goto("/support");
  await expect(page.getByRole("link", { name: "Finance", exact: true })).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog").getByRole("link", { name: "Customer support" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Profit and loss" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "1002" }).click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Reply" }).fill("Thanks, we are looking into the sound.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByRole("dialog").getByText("Thanks, we are looking into the sound.").first()).toBeVisible();
  await page.goto("/pnl");
  await expect(page.getByText(/Your role can’t open/)).toBeVisible();
  expect((await context.request.get(`${ADMIN}/api/admin/analytics/pnl`)).status()).toBe(403); // the server refuses too
});

test("signing in on the page opens the portal the first time, also for the next person in the same tab", async ({ page, context }) => {
  const list = (await (await context.request.get(`${API}/auth/local/demo-accounts`)).json()) as { staff: boolean; email: string; password: string; label: string }[];
  const enter = async (label: string) => {
    const who = list.find((x) => x.staff && x.label.includes(label))!;
    await page.getByLabel("Email").fill(who.email);
    await page.getByLabel("Password").fill(who.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
  };
  await page.goto("/"); // signed out: the portal remembers that and shows the sign-in page
  await expect(page).toHaveURL(/login$/);
  await enter("Super Admin");
  await expect(page.getByRole("heading", { level: 1, name: "Executive dashboard" })).toBeVisible();
  await expect(page).toHaveURL(`${ADMIN}/`);
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/login$/);
  await enter("Support");
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Finance", exact: true })).toHaveCount(0);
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

test("the finder opens a module from the keyboard, and quick filter clicks are all kept", async ({ page, context }) => {
  const errors = watch(page);
  await signIn(context, "Super Admin", true);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Waiting for staff" })).toBeVisible();
  await page.getByRole("link", { name: /Support tickets/ }).click();
  await expect(page).toHaveURL(/support\?f_status=open/);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog").getByRole("link")).toHaveCount(42);
  await page.keyboard.type("subscr");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Subscriptions" })).toBeVisible();
  await page.getByRole("button", { name: "Status", exact: true }).first().click();
  for (const name of ["Active", "Cancelled", "Expired"]) await page.getByRole("menuitemcheckbox", { name }).click();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/f_status=active%2Ccancelled%2Cexpired/);
  await page.getByRole("button", { name: "Remove filter Status: Cancelled" }).click();
  await expect(page).toHaveURL(/f_status=active%2Cexpired/);
  await page.getByRole("button", { name: "Started", exact: true }).first().click();
  await page.getByRole("button", { name: "Last 7 days" }).click();
  await expect(page).toHaveURL(/from=.*to=/);
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page).toHaveURL(/subscriptions$/);
  expect(errors).toEqual([]);
});

test("details show who changed a record, and typed changes are never lost without asking", async ({ page, context }) => {
  await signIn(context, "Super Admin", true);
  await page.goto("/partners");
  await page.getByRole("button", { name: "Example Studio" }).click();
  const box = page.getByRole("dialog");
  await box.getByRole("button", { name: "Edit" }).click();
  const website = box.getByLabel(/^Name/).first();
  const name = await website.inputValue();
  await website.fill("Something else");
  await page.keyboard.press("Escape");
  const ask = page.getByRole("dialog", { name: "Discard your changes?" });
  await expect(ask.getByRole("button", { name: "Keep editing" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(website).toHaveValue("Something else");
  await website.fill(`${name} 2`);
  await box.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.getByRole("button", { name: `${name} 2` }).click();
  await expect(box.getByRole("heading", { name: "Changes by staff" })).toBeVisible();
  await expect(box.getByText("by arena_admin").first()).toBeVisible();
  await box.getByRole("button", { name: "Next record" }).or(box.getByRole("button", { name: "Previous record" })).first().focus();
  await expect(box.getByText(/^\d of \d$/)).toBeVisible();
});

test("the portal never offers a way to edit or delete a verified result", async ({ page, context }) => {
  await signIn(context, "Super Admin", true);
  await page.goto("/results");
  await page.getByRole("button", { name: "Row actions" }).first().click();
  await expect(page.getByRole("menuitem", { name: "View details" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /^(Edit|Delete)/ })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "View details" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: /^(Edit|Delete)/ })).toHaveCount(0);
  const rows = await (await context.request.get(`${ADMIN}/api/admin/resources/results/rows?size=5`)).json();
  const url = `${ADMIN}/api/admin/resources/results/rows/${rows.rows[0]._id}`, headers = { "x-lush-client": "admin", origin: ADMIN };
  expect((await context.request.patch(url, { headers, data: { score: 1 } })).ok()).toBe(false); // the server refuses too
  expect((await context.request.delete(url, { headers })).ok()).toBe(false);
});
