import { expect, test, type Page } from "@playwright/test";
import { messages } from "../../src/lib/messages";

const PASSWORD = "password123";
const uniqueEmail = (): string =>
  `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;

async function devMailUrl(page: Page, to: string, kind: string): Promise<string> {
  let found = "";
  await expect
    .poll(
      async () => {
        const response = await page.request.get(`/api/v1/dev/mail?to=${encodeURIComponent(to)}`);
        if (!response.ok()) {
          return "";
        }
        const body = (await response.json()) as {
          data?: { messages?: Array<{ kind: string; url: string }> };
        };
        found = body.data?.messages?.find((message) => message.kind === kind)?.url ?? "";
        return found;
      },
      { timeout: 20_000 },
    )
    .not.toBe("");
  return found;
}

async function signupAndVerify(page: Page, email: string): Promise<void> {
  await page.goto("/signup");
  await page.getByLabel(messages.form.name).fill("E2E Student");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill(PASSWORD);
  await page.getByRole("button", { name: messages.form.signupSubmit }).click();
  await expect(page.getByText(messages.auth.signupDone)).toBeVisible();

  const link = await devMailUrl(page, email, "email_verify");
  await page.goto(link);
  await expect(page.getByText(messages.auth.verified)).toBeVisible();
}

async function login(page: Page, email: string, next?: string): Promise<void> {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill(PASSWORD);
  await page.getByRole("button", { name: messages.form.loginSubmit }).click();
}

test("signup, verify through the dev mail adapter, login and logout", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);

  await login(page, email);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: messages.account.title })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();

  await page.goto("/login");
  await expect(page).toHaveURL(/\/account$/);

  await page.getByRole("button", { name: messages.account.logout }).click();
  await page.goto("/");
  await expect(page.getByRole("link", { name: messages.nav.login })).toBeVisible();
  await expect(page.getByRole("link", { name: messages.nav.signup })).toBeVisible();
});

test("wrong password shows the Bengali error", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);

  await page.goto("/login");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill("wrong-password");
  await page.getByRole("button", { name: messages.form.loginSubmit }).click();
  await expect(page.getByText(messages.errors.invalidCredentials)).toBeVisible();
});

test("next returns the user to a same-site page after login", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);
  await login(page, email, "/account?tab=history");
  await expect(page).toHaveURL(/\/account\?tab=history$/);
});

test("an external next URL is rejected and login falls back to account", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);
  await login(page, email, "https://evil.example/steal");
  await expect(page).toHaveURL(/\/account$/);
  expect(page.url()).not.toContain("evil.example");
});
