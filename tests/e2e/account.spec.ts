import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

const PASSWORD = "password123";
const uniqueEmail = (): string =>
  `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;

async function signupAndVerify(
  page: import("@playwright/test").Page,
  email: string,
): Promise<void> {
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

test("account page renders tabs at 360px without horizontal overflow", async ({ page }) => {
  const email = uniqueEmail();
  await signupAndVerify(page, email);

  await page.goto("/login");
  await page.getByLabel(messages.form.email).fill(email);
  await page.getByLabel(messages.form.password).fill(PASSWORD);
  await page.getByRole("button", { name: messages.form.loginSubmit }).click();
  await expect(page).toHaveURL(/\/account$/);

  await expect(page.getByRole("tab", { name: messages.accountTabs.profile })).toBeVisible();
  await expect(page.getByRole("tab", { name: messages.accountTabs.history })).toBeVisible();
  await expect(page.getByRole("tab", { name: messages.accountTabs.security })).toBeVisible();
  await expect(page.getByRole("tab", { name: messages.accountTabs.preferences })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);

  await page.getByRole("tab", { name: messages.accountTabs.history }).click();
  await expect(page.getByText(messages.accountTabs.historyEmptyTitle)).toBeVisible();

  await page.getByRole("tab", { name: messages.accountTabs.preferences }).click();
  await expect(page.getByRole("radio", { name: messages.accountTabs.themeDark })).toBeVisible();
});
