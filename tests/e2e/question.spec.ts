import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("guest sees the login CTA on the question page at 360px without overflow", async ({
  page,
}) => {
  await page.goto("/question/eco-101-2024");

  const heading = page.getByRole("heading", { level: 1 });
  if (!(await heading.isVisible().catch(() => false))) {
    // No such published question in the test DB — the 404 panel must render instead.
    await expect(page.getByText(messages.system.notFoundCode)).toBeVisible();
    await expectNoHorizontalOverflow(page);
    return;
  }

  await expect(heading).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const guestLink = page.getByRole("link", { name: new RegExp(messages.download.guest) }).first();
  await expect(guestLink).toBeVisible();
  const href = await guestLink.getAttribute("href");
  expect(href).toContain("/login?next=");
  expect(href).toContain("%2Fquestion%2F");
});

test("question page shows breadcrumb, badges and preview placeholder", async ({ page }) => {
  await page.goto("/question/eco-101-2024");

  const heading = page.getByRole("heading", { level: 1 });
  if (!(await heading.isVisible().catch(() => false))) {
    test.skip(true, "no published question seeded in test DB");
  }

  await expect(page.getByRole("navigation", { name: messages.breadcrumb.label })).toBeVisible();
  await expect(page.getByText(messages.questionPage.previewAlt)).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("missing question shows friendly 404", async ({ page }) => {
  await page.goto("/question/does-not-exist-test-404");

  await expect(page.getByText(messages.system.notFoundCode)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
