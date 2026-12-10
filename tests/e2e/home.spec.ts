import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

test("home page renders cleanly at 360px in both themes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: messages.demo.h1 })).toBeVisible();

  const toggle = page.locator("header button:visible").first();
  const box = await toggle.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);

  for (const [theme, expectedBackground] of [
    ["light", "rgb(255, 255, 255)"],
    ["dark", "rgb(11, 18, 32)"],
  ] as const) {
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);

    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(background).toBe(expectedBackground);

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
  }
});
