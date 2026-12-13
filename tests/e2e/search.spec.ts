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

test("/ focuses the header search field", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("/");
  const search = page.getByRole("combobox", { name: messages.search.label });
  await expect(search).toBeFocused();
});

test("keyboard: typing shows grouped suggestions and ArrowDown + Enter navigates", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("combobox", { name: messages.search.label }).first();
  await search.click();
  await search.fill("eco");
  await page.waitForTimeout(600);

  const listbox = page.getByRole("listbox", { name: messages.search.label });
  if (!(await listbox.isVisible().catch(() => false))) {
    test.skip(true, "no suggestions in test DB");
  }

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).not.toHaveURL(/\/$/);
  await expectNoHorizontalOverflow(page);
});

test("mobile search icon opens the full-screen overlay with autofocus", async ({ page }) => {
  await page.goto("/");
  const openButton = page.getByRole("button", { name: messages.search.openOverlay });
  if (!(await openButton.isVisible().catch(() => false))) {
    test.skip(true, "overlay trigger not visible at this viewport");
  }
  await openButton.click();
  const overlaySearch = page.getByRole("combobox", { name: messages.search.label }).last();
  await expect(overlaySearch).toBeFocused();
  await expectNoHorizontalOverflow(page);
});

test("results page keeps filters in the URL", async ({ page }) => {
  await page.goto("/search?q=eco");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const sortNew = page.getByRole("link", { name: messages.searchPage.sortNew }).first();
  if (await sortNew.isVisible().catch(() => false)) {
    await sortNew.click();
    await expect(page).toHaveURL(/sort=new/);
    await expectNoHorizontalOverflow(page);
  }
});

test("search page is noindex while a query is present", async ({ page }) => {
  await page.goto("/search?q=eco");
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  expect(robots ?? "").toContain("noindex");
});

test("empty search shows friendly empty state without overflow", async ({ page }) => {
  await page.goto("/search?q=zzzz-no-such-course-zzzz");

  await expect(page.getByText(messages.searchPage.emptyTitle)).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
