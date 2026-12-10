# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: home.spec.ts >> home page renders cleanly at 360px in both themes
- Location: tests\e2e\home.spec.ts:4:1

# Error details

```
Error: expect(received).toBeGreaterThanOrEqual(expected)

Expected: >= 44
Received:    36.96875
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner [ref=e2]:
    - generic [ref=e3]:
      - link "proshnoarchive.com" [ref=e4] [cursor=pointer]:
        - /url: /
      - generic [ref=e5]:
        - navigation "প্রবেশ ও নিবন্ধন" [ref=e6]:
          - link "লগইন" [ref=e7] [cursor=pointer]:
            - /url: /login
          - generic [aria-hidden] [ref=e8]: /
          - link "সাইন-আপ" [ref=e9] [cursor=pointer]:
            - /url: /signup
        - button "ডার্ক থিম চালু করুন" [ref=e10]
  - main [ref=e13]:
    - generic [ref=e14]:
      - generic [ref=e15]:
        - heading "proshnoarchive.com" [level=1] [ref=e16]
        - generic [ref=e17]: নতুন
      - paragraph [ref=e18]: জাতীয় বিশ্ববিদ্যালয়ের বিগত পরীক্ষার প্রশ্নপত্রের আর্কাইভ
      - generic [ref=e19]: কোর্স খুঁজুন
      - searchbox "কোর্স খুঁজুন" [ref=e20]
      - paragraph [ref=e21]: থিম বদলাতে উপরের ডানদিকের বাটন ব্যবহার করুন।
    - generic [ref=e22]:
      - heading "ডিজাইন টোকেন" [level=2] [ref=e23]
      - paragraph [ref=e24]: রঙ, ফন্ট ও ব্যাসার্ধ এক জায়গায় সংজ্ঞায়িত, তাই থিম বদলালেও সব কিছু ঠিক থাকে।
      - generic [ref=e25]:
        - generic [ref=e26]: primary
        - generic [ref=e27]: surface
        - generic [ref=e28]: card
    - generic [ref=e29]:
      - heading "টাইপোগ্রাফি" [level=2] [ref=e30]
      - paragraph [ref=e31]: বাংলা পাঠ্য ১৬ পিক্সেলে এবং ১.৭ লাইন-হাইটে পড়তে ভালো লাগে।
      - paragraph [ref=e32]: H1
      - paragraph [ref=e33]: H3
      - paragraph [ref=e34]: Small
    - generic [ref=e35]:
      - heading "বাটন" [level=2] [ref=e36]
      - generic [ref=e37]:
        - button "প্রাথমিক বাটন" [ref=e38]
        - button "সেকেন্ডারি বাটন" [ref=e39]
        - button "ঘোস্ট বাটন" [ref=e40]
        - button "নিষ্ক্রিয় বাটন" [disabled]
      - paragraph [ref=e41]: এই বাটনটি এখন নিষ্ক্রিয়।
    - generic [ref=e42]:
      - heading "অবস্থা" [level=2] [ref=e43]
      - generic [ref=e44]:
        - generic [ref=e45]: খসড়া
        - generic [ref=e48]: পর্যালোচনায়
        - generic [ref=e52]: প্রকাশিত
        - generic [ref=e56]: প্রত্যাখ্যাত
        - generic [ref=e61]: অপ্রকাশিত
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { messages } from "../../src/lib/messages";
  3  | 
  4  | test("home page renders cleanly at 360px in both themes", async ({ page }) => {
  5  |   await page.goto("/");
  6  |   await expect(page.getByRole("heading", { level: 1, name: messages.demo.h1 })).toBeVisible();
  7  | 
  8  |   const toggle = page.locator("header button:visible").first();
  9  |   const box = await toggle.boundingBox();
  10 |   expect(box?.height).toBeGreaterThanOrEqual(44);
> 11 |   expect(box?.width).toBeGreaterThanOrEqual(44);
     |                      ^ Error: expect(received).toBeGreaterThanOrEqual(expected)
  12 | 
  13 |   for (const [theme, expectedBackground] of [
  14 |     ["light", "rgb(255, 255, 255)"],
  15 |     ["dark", "rgb(11, 18, 32)"],
  16 |   ] as const) {
  17 |     await page.evaluate((value) => {
  18 |       document.documentElement.dataset.theme = value;
  19 |     }, theme);
  20 | 
  21 |     const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  22 |     expect(background).toBe(expectedBackground);
  23 | 
  24 |     const hasHorizontalOverflow = await page.evaluate(() => {
  25 |       return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  26 |     });
  27 |     expect(hasHorizontalOverflow).toBe(false);
  28 |   }
  29 | });
  30 | 
```