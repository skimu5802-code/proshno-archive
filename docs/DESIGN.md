# DESIGN.md — proshnoarchive.com

Design rules for every UI task. Full rationale is in the plan document (Appendix A). Mobile first: design at **360 px**, then 768 / 1024 / 1280.

## 1. Principles

1. Search first; decoration second. Search/filter is one tap away on every page.
2. Download in three taps: home → course → question download.
3. Calm and trustworthy: neutral, tidy, no ad-like visuals.
4. Light pages: usable on slow 3G; budget images, fonts, animation.
5. Never leave the user stuck: every error, empty state and limit explains what happened and what to do.
6. One design language for public site and admin; admin is denser, not different.

## 2. Voice

Friendly senior-classmate tone. Simple spoken Bengali, "আপনি" form. Keep `PDF`, `Login`, course codes in English. Errors never blame the user and end with the next step.

## 3. Tokens

Put these in `globals.css` and the Tailwind config. **No hard-coded colors or px values in components.**

```css
:root {
  --bg: #ffffff;
  --surface: #f6f8fb;
  --border: #e2e8f0;
  --text: #0f172a;
  --text-muted: #475569;
  --primary: #2554c7;
  --primary-contrast: #ffffff;
  --accent: #f5a524;
  --success: #15803d;
  --warning: #b45309;
  --danger: #b91c1c;
  --radius-sm: 8px;
  --radius-md: 12px;
  --font-bn: "Noto Sans Bengali", system-ui, sans-serif;
  --font-en: "Inter", system-ui, sans-serif;
}
:root[data-theme="dark"] {
  --bg: #0b1220;
  --surface: #131c2e;
  --border: #26324a;
  --text: #e8edf7;
  --text-muted: #9aa7bf;
  --primary: #7c9cf5;
  --primary-contrast: #0b1220;
  --accent: #f5b84b;
  --success: #4ade80;
  --warning: #fbbf24;
  --danger: #f87171;
}
```

Accent is for highlights and badges only, never for text. Status is never color alone: always icon + label.

Status badges: draft (gray) · in review (warning) · published (success) · rejected (danger) · unpublished (gray, dotted border).

## 4. Typography

- Fonts: Noto Sans Bengali (or Hind Siliguri) + Inter, **self-hosted**, subset, weights 400/500/700, `font-display: swap`.
- Bengali rules: body ≥ 16 px, line-height 1.7, no uppercase, no italics, no letter-spacing, weight ≥ 400, max line length 65 characters.

| Level   | Size / line-height   | Weight        |
| ------- | -------------------- | ------------- |
| Display | 32/40 (28 on mobile) | 700           |
| H1      | 24/32                | 700           |
| H2      | 20/28                | 700           |
| H3      | 18/26                | 500           |
| Body    | 16/27                | 400           |
| Small   | 14/22                | 400           |
| Caption | 12/18                | 400 (minimum) |

## 5. Layout and shape

- 4 px base grid; spacing scale 4, 8, 12, 16, 24, 32, 48, 64.
- Container max 1120 px; 16 px side padding on mobile.
- Public: 1 column mobile, 2 tablet, filters sidebar + 3 columns desktop.
- Admin: bottom nav on mobile (max 5 items: Dashboard, Questions, Upload, Content, More); left sidebar on desktop. Lists are **cards on mobile**, tables only on desktop.
- Radius 8 (controls), 12 (cards, modals), pill (badges). Cards use a 1 px border; shadows only on modals and dropdowns.
- Touch targets ≥ 44×44 px, ≥ 8 px apart. Primary actions sit in the lower half of the screen.

## 6. Components

| Component  | Rules                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Button     | 48 px high mobile / 40 px desktop admin. Primary, Secondary, Ghost, Danger. One Primary per screen. Disabled state says why.                           |
| Input      | Visible label above (placeholder is not a label), 48 px, 16 px font, error text below with icon, proper `inputmode` and `autocomplete`.                |
| Search     | Large on home, in header elsewhere. Suggestions while typing (5–8), matches course code and Bengali/English names. Empty result suggests alternatives. |
| Combobox   | Searchable for long lists (32 departments, courses). Full-screen bottom sheet on mobile.                                                               |
| Filters    | "Filter" button → bottom sheet; active filters as removable chips; "Clear all".                                                                        |
| Modal      | Bottom sheet on mobile, centered dialog on desktop. Focus trap, Esc closes. Destructive actions state the consequence.                                 |
| Toast      | 3 s for success; errors stay until dismissed; `aria-live`.                                                                                             |
| Loading    | Skeletons for lists; button spinner + text change; no spinner under 1 s.                                                                               |
| Pagination | "Load more" on mobile, numbered links on desktop (crawlable).                                                                                          |
| Breadcrumb | Collapses on mobile (… › Department › Course); matches JSON-LD.                                                                                        |

**Question card:** title (course name, max 2 lines) → course code + year + session badges → format icons (PDF always; Word/MD if present) → download button. Whole card links to the question page; the download button is its own target.

**Download button states:**

| State            | Label                              | Action                           |
| ---------------- | ---------------------------------- | -------------------------------- |
| Guest            | লগইন করে ডাউনলোড করুন               | Go to login, return and continue |
| Email unverified | ডাউনলোডের আগে ইমেইল যাচাই করুন      | Offer "resend"                   |
| Ready            | PDF ডাউনলোড (2.1 MB)               | Start download                   |
| In progress      | ফাইল তৈরি হচ্ছে… (disabled)         | —                                |
| Done             | toast: ডাউনলোড শুরু হয়েছে            | —                                |
| Daily limit      | আজকের সীমা শেষ। কাল আবার চেষ্টা করুন | Show reset time                  |
| Error            | ডাউনলোড করা যায়নি। আবার চেষ্টা করুন  | Retry                            |
| Paid (future)    | ৳XX দিয়ে ডাউনলোড করুন               | Payment flow                     |

## 7. Key patterns

- **Home:** question + big search; "your department" (profile or popular); recently added questions.
- **Login gate:** after login return to the exact page; signup asks only name, email, phone, password; the rest is "later".
- **Empty states:** reason + next step (e.g. "এই কোর্সের প্রশ্ন এখনো যুক্ত হয়নি").
- **Context:** every listing page shows department, program and year clearly.
- **Admin upload:** stepper (1 Course → 2 Exam → 3 Files → 4 Submit), one step per screen, progress bar, sticky bottom action bar, instant error for wrong files, duplicate warning.
- **Admin review:** PDF preview on top, below: Approve / Return with reason.

## 8. Microcopy samples

| Where              | Text                                                      |
| ------------------ | --------------------------------------------------------- |
| Search placeholder | কোর্স কোড বা নাম লিখুন, যেমন ECO 101                        |
| No results         | কিছু পাওয়া যায়নি। বানান বদলে বা শুধু কোর্স কোড দিয়ে চেষ্টা করুন |
| Wrong login        | ইমেইল বা পাসওয়ার্ড মেলেনি                                  |
| Verification sent  | যাচাই লিংক পাঠানো হয়েছে। ইনবক্স বা স্প্যাম ফোল্ডার দেখুন       |
| Network error      | ইন্টারনেট সংযোগ দেখুন, তারপর আবার চেষ্টা করুন                 |
| Delete confirm     | এই প্রশ্ন মুছবেন? পাবলিক পেজ থেকেও সরে যাবে                  |

## 8b. Icons and images

Lucide icons, 20/24 px, 1.5–2 stroke, `currentColor`; icon-only buttons need `aria-label`. Images: WebP, ≤ 600 px wide, explicit width/height, lazy. No stock photos. Illustrations only for empty/error pages (simple SVG < 5 KB).

## 9. Motion

120–200 ms ease-out, only to show state change. No decorative or looping animation. Respect `prefers-reduced-motion`.

## 10. Accessibility (WCAG 2.2 AA)

Contrast 4.5:1 (3:1 large text/icons) in light and dark · everything keyboard operable · visible 2 px focus ring in `--primary`, never `outline: none` · semantic landmarks, one `h1` per page · labels tied to inputs, errors via `aria-describedby` · `lang="bn"` with `lang="en"` on English runs · usable at 200% zoom, sizes in `rem`.

## 11. Performance budget

Mobile LCP < 2.5 s, CLS < 0.1, INP < 200 ms. Public page JS < 170 KB gzip. Fonts ≈ 100 KB total. Heavy libraries (charts, editors) admin-only and lazy-loaded. Preview images load on demand.

## 12. Design QA checklist (end of every phase)

- [ ] 360 / 768 / 1280 px: no horizontal scroll, no clipped text
- [ ] Tested with real Bengali strings (long course names, conjuncts), empty and error states
- [ ] Light and dark pass contrast
- [ ] All targets ≥ 44 px; keyboard focus visible
- [ ] Usable on throttled 3G
- [ ] Every download state implemented and tested
- [ ] Tried on a real low-RAM Android phone; 5 students asked to "download the 2022 ECO 101 question" unaided
