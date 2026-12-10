import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

const STATIC_PAGES = [
  { path: "/about", title: messages.staticPages.about.title },
  { path: "/privacy", title: messages.staticPages.privacy.title },
  { path: "/terms", title: messages.staticPages.terms.title },
  { path: "/contact", title: messages.staticPages.contact.title },
] as const;

for (const staticPage of STATIC_PAGES) {
  test(`${staticPage.path} renders at 360px without horizontal overflow`, async ({ page }) => {
    await page.goto(staticPage.path);

    await expect(page.getByRole("heading", { level: 1, name: staticPage.title })).toBeVisible();
    await expect(page.getByText(messages.staticPages.lastUpdated)).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
}

test("contact form submits and shows the success state", async ({ page }) => {
  await page.goto("/contact");

  await page.getByLabel(messages.contact.nameLabel).fill("Test User");
  await page.getByLabel(messages.contact.emailLabel).fill("visitor@test.local");
  await page.getByLabel(messages.contact.messageLabel).fill("এই প্রশ্নপত্রে একটি ভুল আছে।");
  await page.getByLabel(messages.contact.questionLinkLabel).fill("/question/eco-101-2024");

  await page.getByRole("button", { name: messages.contact.submit }).click();

  await expect(page.getByText(messages.contact.successTitle)).toBeVisible();
  await expect(page.getByText(messages.contact.successBody)).toBeVisible();
});
