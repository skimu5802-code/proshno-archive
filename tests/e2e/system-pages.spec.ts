import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

test("404 page renders at 360px without horizontal overflow", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");

  await expect(page.getByText(messages.system.notFoundCode)).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: messages.system.notFoundTitle }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: messages.system.notFoundHome })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);
});

test("offline banner appears when the network drops", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByText(messages.system.offlineTitle)).toBeVisible();

  await context.setOffline(false);
});
