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

test("department page renders at 360px without overflow and tabs are URL-synced", async ({
  page,
}) => {
  await page.goto("/department/economics");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const tabs = page.getByRole("navigation", { name: messages.departmentPage.programsLabel });
  const links = tabs.getByRole("link");
  if ((await links.count()) > 0) {
    await links.first().click();
    await expect(page).toHaveURL(/[?&]program=/);
    const activeTab = tabs.locator("[aria-current='page']");
    await expect(activeTab).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});

test("program-year page: search and sort live in the URL", async ({ page }) => {
  await page.goto("/department/economics/honours/1");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const search = page.locator("#program-year-search");
  await search.fill("eco");
  await page.getByRole("button", { name: messages.programYearPage.searchButton }).click();
  await expect(page).toHaveURL(/[?&]q=eco/);
  await expectNoHorizontalOverflow(page);
});

test("course page: year pills are URL-synced and download is a separate guest target", async ({
  page,
}) => {
  await page.goto("/course/eco-101");

  const heading = page.getByRole("heading", { level: 1 });
  if (await heading.isVisible().catch(() => false)) {
    await expectNoHorizontalOverflow(page);

    const yearNav = page.getByRole("navigation", { name: messages.coursePage.selectYearLabel });
    const yearLinks = yearNav.getByRole("link");
    if ((await yearLinks.count()) > 1) {
      await yearLinks.nth(1).click();
      await expect(page).toHaveURL(/[?&]year=\d{4}/);
      await expectNoHorizontalOverflow(page);
    }

    const guestDownload = page.getByRole("link", { name: new RegExp(messages.download.guest) });
    if ((await guestDownload.count()) > 0) {
      const href = await guestDownload.first().getAttribute("href");
      expect(href).toContain("/login?next=");
      expect(href).toContain("%2Fquestion%2F");
    }
  }
});

test("missing department shows the friendly 404 with search and popular departments", async ({
  page,
}) => {
  await page.goto("/department/no-such-department-test");

  await expect(page.getByText(messages.system.notFoundCode)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
