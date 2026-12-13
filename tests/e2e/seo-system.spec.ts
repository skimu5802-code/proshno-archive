import { expect, test } from "@playwright/test";
import { messages } from "../../src/lib/messages";

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);
}

async function jsonLdTypes(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => {
    const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    const types: string[] = [];
    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent ?? "{}") as Record<string, unknown>;
        const type = parsed["@type"];
        if (typeof type === "string") types.push(type);
        const graph = parsed["@graph"];
        if (Array.isArray(graph)) {
          for (const item of graph) {
            const itemType = (item as Record<string, unknown>)["@type"];
            if (typeof itemType === "string") types.push(itemType);
          }
        }
      } catch {
        // Non-JSON script — ignore.
      }
    }
    return types;
  });
}

test("home has canonical, WebSite JSON-LD with SearchAction", async ({ page }) => {
  await page.goto("/");

  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toBeTruthy();

  const types = await jsonLdTypes(page);
  expect(types).toContain("WebSite");

  const jsonLd = await page.evaluate(() => {
    const script = document.querySelector('script[type="application/ld+json"]');
    return script ? (JSON.parse(script.textContent ?? "{}") as Record<string, unknown>) : null;
  });
  expect(jsonLd?.["@type"]).toBe("WebSite");
  expect(jsonLd?.potentialAction).toBeTruthy();
});

test("department page has canonical and CollectionPage + Breadcrumb JSON-LD", async ({ page }) => {
  await page.goto("/department/economics");

  const headingVisible = await page
    .getByRole("heading", { level: 1 })
    .isVisible()
    .catch(() => false);
  test.skip(!headingVisible, "no such department in test DB");

  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toContain("/department/economics");

  const types = await jsonLdTypes(page);
  expect(types).toContain("CollectionPage");
  expect(types).toContain("BreadcrumbList");
});

test("course page has canonical and LearningResource JSON-LD", async ({ page }) => {
  await page.goto("/course/eco-101");

  const headingVisible = await page
    .getByRole("heading", { level: 1 })
    .isVisible()
    .catch(() => false);
  test.skip(!headingVisible, "no such course in test DB");

  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toContain("/course/eco-101");

  const types = await jsonLdTypes(page);
  expect(types).toContain("LearningResource");
  expect(types).toContain("BreadcrumbList");
});

test("question page has canonical and LearningResource JSON-LD", async ({ page }) => {
  await page.goto("/question/eco-101-2024");

  const headingVisible = await page
    .getByRole("heading", { level: 1 })
    .isVisible()
    .catch(() => false);
  test.skip(!headingVisible, "no such question in test DB");

  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toContain("/question/eco-101-2024");

  const types = await jsonLdTypes(page);
  expect(types).toContain("LearningResource");
  expect(types).toContain("BreadcrumbList");
});

test("404 shows search field, home link and popular departments when present", async ({ page }) => {
  await page.goto("/this-page-does-not-exist-seo");

  await expect(page.getByText(messages.system.notFoundCode)).toBeVisible();
  await expect(page.getByRole("searchbox").or(page.getByRole("combobox")).first()).toBeVisible();
  await expect(page.getByRole("link", { name: messages.system.notFoundHome })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("static pages render in both themes at 360px", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.goto("/about");
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});

test("contact form shows field validation errors on empty submit", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: messages.contact.submit }).click();

  await expect(page.getByText(messages.contact.nameRequired)).toBeVisible();
  await expect(page.getByText(messages.contact.emailInvalid)).toBeVisible();
  await expect(page.getByText(messages.contact.messageRequired)).toBeVisible();
});

test("sitemap and robots are served", async ({ page }) => {
  const sitemapResponse = await page.request.get("/sitemap.xml");
  expect(sitemapResponse.ok()).toBe(true);
  const sitemapBody = await sitemapResponse.text();
  expect(sitemapBody).toContain("<urlset");

  const robotsResponse = await page.request.get("/robots.txt");
  expect(robotsResponse.ok()).toBe(true);
  const robotsBody = await robotsResponse.text();
  expect(robotsBody).toContain("Disallow: /admin/");
  expect(robotsBody).toContain("Sitemap:");
});

test("admin pages carry noindex robots meta", async ({ page }) => {
  await page.goto("/admin/login");
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  expect(robots ?? "").toContain("noindex");
});

test("account page carries noindex robots meta", async ({ page }) => {
  await page.goto("/account");
  // Guests are redirected to login (also noindex); logged-in users get the account page itself.
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  expect(robots ?? "").toContain("noindex");
});
