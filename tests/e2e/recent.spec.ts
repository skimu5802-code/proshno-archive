import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

test("recent page renders at 360px without horizontal overflow", async ({ page }) => {
  await page.goto("/recent");

  await expect(page.getByRole("heading", { level: 1, name: messages.recent.title })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);

  const filterNav = page.getByRole("navigation", { name: messages.recent.filterLabel });
  await expect(filterNav.getByRole("link", { name: messages.recent.allPrograms })).toBeVisible();
});
