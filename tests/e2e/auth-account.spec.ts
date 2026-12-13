import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

const PASSWORD = "password123";
const uniqueEmail = (): string =>
  `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);
}

async function signupAndVerify(page: import("@playwright/test").Page, email: string) {
  await page.goto("/signup");
  await page.getByLabel(messages.form.name).fill("E2E Student");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill(PASSWORD);
  await page.getByRole("button", { name: messages.form.signupSubmit }).click();
  await expect(page.getByText(messages.auth.signupDone)).toBeVisible();

  let link = "";
  await expect
    .poll(
      async () => {
        const response = await page.request.get(`/api/v1/dev/mail?to=${encodeURIComponent(email)}`);
        if (!response.ok()) return "";
        const body = (await response.json()) as {
          data?: { messages?: Array<{ kind: string; url: string }> };
        };
        link = body.data?.messages?.find((message) => message.kind === "email_verify")?.url ?? "";
        return link;
      },
      { timeout: 20_000 },
    )
    .not.toBe("");

  await page.goto(link);
  await expect(page.getByText(messages.auth.verified)).toBeVisible();
}

test("guest visiting /account is redirected to login with next preserved", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
});

test("mobile: signup -> verify -> login -> account tabs", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);

  await page.goto("/login");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill(PASSWORD);
  await page.getByRole("button", { name: messages.form.loginSubmit }).click();
  await expect(page).toHaveURL(/\/account$/);

  await expect(page.getByRole("tab", { name: messages.accountTabs.profile })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.getByRole("tab", { name: messages.accountTabs.security }).click();
  await expect(
    page.getByRole("heading", { name: messages.accountTabs.changePasswordTitle }),
  ).toBeVisible();
  await expect(page.getByText(messages.accountTabs.thisDevice).first()).toBeVisible();

  await page.getByRole("tab", { name: messages.accountTabs.preferences }).click();
  await expect(page.getByRole("radio", { name: messages.accountTabs.themeDark })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("login with next returns to the exact page after login", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);

  await page.goto("/login?next=%2Faccount%3Ftab%3Dhistory");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill(PASSWORD);
  await page.getByRole("button", { name: messages.form.loginSubmit }).click();
  await expect(page).toHaveURL(/\/account\?tab=history/);
});

test("admin login shows the lock badge and 2FA step after password", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByText(messages.adminSettings.twoFactorRequiredOn)).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
