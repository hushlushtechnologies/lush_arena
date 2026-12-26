import { expect, test } from "@playwright/test";
import { API, watch } from "./helpers";
const stamp = Date.now().toString(36).slice(-7);
const email = `new-${stamp}@players.test`, username = `new_${stamp}`, first = `First-${stamp}-1`, second = `Second-${stamp}-2`;

test("register, verify with the emailed code, sign out, reset the password and sign back in", async ({ page, request }) => {
  const errors = watch(page);
  const code = async () => { const mail = (await (await request.get(`${API}/auth/local/mailbox?email=${encodeURIComponent(email)}`)).json()) as { body: string }[]; return /\b\d{6}\b/.exec(mail[0]!.body)![0]; };
  await page.goto("/register");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused(); // empty form: the first problem gets focus
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Display name").fill("New Player");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(first);
  await page.getByLabel("Date of birth").fill("2015-01-01");
  await page.getByRole("checkbox", { name: /accept the terms/ }).click();
  await page.getByRole("checkbox", { name: /privacy policy/ }).click();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /18|older|age/i }).first()).toBeVisible(); // too young is refused
  await page.getByLabel("Date of birth").fill("1995-04-12");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/verify");
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await page.getByLabel("6-digit code").fill(await code());
  await page.getByRole("button", { name: "Verify email" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  // A new player gets four first steps. The email is done already, and closing them lasts.
  const steps = page.getByRole("region", { name: "First steps" });
  await expect(steps.getByText("1 of 4 done")).toBeVisible();
  await expect(steps.getByRole("link", { name: /Play your first round/ })).toBeVisible();
  await steps.getByRole("button", { name: "Hide first steps" }).click();
  await expect(steps).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Play now" })).toBeVisible();
  await expect(steps).toHaveCount(0);
  await page.getByRole("button", { name: /New Player|Account/ }).first().click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  await page.goto("/forgot");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByLabel("New password")).toBeVisible();
  await page.getByLabel("6-digit code").fill(await code());
  await page.getByLabel("New password").fill(second);
  await page.getByRole("button", { name: "Change password" }).click();
  await page.waitForURL("**/login?reset=1");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(first);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(second);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((u) => u.pathname === "/");
  expect(errors).toEqual([]);
});
