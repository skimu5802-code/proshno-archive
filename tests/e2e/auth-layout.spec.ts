import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

const AUTH_PAGES = [
  { path: "/login", title: messages.nav.login },
  { path: "/signup", title: messages.nav.signup },
  { path: "/forgot-password", title: messages.form.forgotTitle },
  { path: "/reset-password", title: messages.form.resetTitle },
  { path: "/verify-email", title: messages.form.verifyTitle },
] as const;

for (const authPage of AUTH_PAGES) {
  test(`${authPage.path} renders at 360px without horizontal overflow`, async ({ page }) => {
    await page.goto(authPage.path);

    await expect(page.getByRole("heading", { level: 1, name: authPage.title })).toBeVisible();
    await expect(
      page.getByRole("link", { name: new RegExp(messages.authLayout.backHome) }),
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
}

test("password toggle reveals the password on login", async ({ page }) => {
  await page.goto("/login");

  const password = page.getByLabel(messages.form.password);
  await expect(password).toHaveAttribute("type", "password");

  await page.getByRole("button", { name: messages.authLayout.showPassword }).click();
  await expect(password).toHaveAttribute("type", "text");
});
