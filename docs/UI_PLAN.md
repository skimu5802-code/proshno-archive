# UI_PLAN.md — proshnoarchive.com

Complete UI/UX plan for the public site, account area and admin panel. **Supersedes `UI_GUIDE.md`.** Works with `PROJECT.md`, `CONVENTIONS.md`, `DESIGN.md`. Page-by-page specs are in `UI_SCREENS.md` (give the AI only the page it is building plus this file).

Stack facts the AI must respect: Next.js 16 with `cacheComponents: true`, React 19, **Tailwind CSS 4** (no `tailwind.config.ts`; tokens live in CSS `@theme`), shadcn/ui, lucide-react, Prisma.

---

## 0. How to read this plan

1. Foundations (§2–§5) apply to every page.
2. Components (§6) are built once, then reused. Never restyle a component inside a page.
3. Pages are specified at **three layouts**: Large (≥1024), Medium (768–1023), Small (<768). Build small first in code (mobile-first CSS), but **design and review large first**: the large layout is the reference picture; small is what remains when width runs out.
4. Anything marked **[owner approval]** needs the owner's OK before installing or changing.

## 1. Corrections to `UI_GUIDE.md` (already decided, do not repeat the mistakes)

| #   | Problem in the old guide                                                                       | Decision                                                                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `revalidate`, `dynamic` route exports                                                          | Incompatible with `cacheComponents`. Public data uses `"use cache"` + `cacheLife()` + `cacheTag()`; user/session/settings reads run at request time inside `<Suspense>`. Never `export const dynamic/revalidate`.   |
| 2   | "Impersonate" in user management                                                               | **Removed.** Too dangerous; not in scope.                                                                                                                                                                           |
| 3   | Email API key in the settings form                                                             | **Removed.** Secrets live only in `.env`. Settings may show a read-only "Email: configured ✓/✗".                                                                                                                    |
| 4   | Route names differed from `PROJECT.md`                                                         | Final public routes: `/`, `/search`, `/recent`, `/department/[slug]`, `/department/[slug]/[program]/[year]`, `/course/[code]`, `/question/[slug]`, `/about`, `/privacy`, `/terms`, `/contact`. Update `PROJECT.md`. |
| 5   | Build order public → admin                                                                     | **Admin first** (Phase 2), public second (Phase 4). Public pages need content.                                                                                                                                      |
| 6   | `{year}তম বছর`                                                                                 | Use ordinals: **১ম, ২য়, ৩য়, ৪র্থ বর্ষ** via `formatYearBn(n)`.                                                                                                                                                        |
| 7   | Pagination with `onClick` buttons and `isMobile` JS                                            | Real `<a href="?page=n">` links (crawlable). Mobile/desktop difference by CSS only.                                                                                                                                 |
| 8   | Hand-written ThemeProvider (flash of wrong theme, context crash)                               | Use `next-themes` with `attribute="data-theme"`, `defaultTheme="system"`, no flash.                                                                                                                                 |
| 9   | `tailwind.config.ts`, `mobile:` variant, `text-display`, `rounded-control`, `card`, `bg-muted` | Tailwind 4: define in `@theme` (§4). Only classes defined there or standard Tailwind exist.                                                                                                                         |
| 10  | `text-blue-600`, `text-green-600` in dropzone                                                  | Tokens only (`text-primary`, `text-success`, …).                                                                                                                                                                    |
| 11  | Pseudo-API components (`<Combobox>`, `<Toast>`, `<Textarea label>`)                            | Real building blocks: shadcn `Popover` + `Command` (combobox), `Sonner` (toasts), `Label` + `Textarea`. Code in old guide is a sketch only.                                                                         |
| 12  | PDF preview via `iframe` only                                                                  | Admin-only preview route (no watermark, no download count, `no-store`) + "open in new tab" fallback (iOS Safari).                                                                                                   |
| 13  | Search input without label                                                                     | Every input has a label or `aria-label`.                                                                                                                                                                            |
| 14  | Stepper index confusion (0/1-based)                                                            | Steps are 1-based everywhere; `aria-current="step"`.                                                                                                                                                                |
| 15  | Offerings matrix on phones                                                                     | Matrix is large-screen only; small screens use per-course accordion.                                                                                                                                                |

## 2. Design direction

**Name: "Calm Paper."** A student under exam stress should feel: _this is organized, fast and trustworthy._ Modern, not flashy.

What makes it modern and pleasant (all of these are required, not optional polish):

- **Generous space and big type:** large hero heading (fluid 28→48 px), airy sections, 12–16 px radii, 1 px hairline borders.
- **Soft tinted surfaces** instead of grey boxes: `*-soft` tokens for chips, badges, icon wells, empty states.
- **One accent of life per screen:** a faint top gradient behind the home hero and auth brand panel; a decorative "stacked papers" SVG. Nothing else decorative.
- **Colored monograms for departments:** each department tile shows a 2-letter monogram on a faculty tint (6-tint palette, §4.4). Makes 32+ departments scannable.
- **Real interactivity:** instant search with keyboard navigation, filter chips, tab underline that slides, cards that lift on hover, button press feedback, skeleton → content fade, bottom sheets with drag, toasts, optimistic UI in admin.
- **Depth only where it helps:** cards rest flat (border); on hover/focus (pointer devices) they gain `shadow-1` and a primary-tinted border; overlays (menus, dialogs, sheets, toasts) use `shadow-2`.
- **Fast:** no layout shift, skeletons match final layout, nothing blocks on JS except interaction.
- **Calm color:** primary blue for action, amber only as highlight, semantic colors only for status.

Never: stock photos, auto-playing motion, gradients on buttons, emoji as icons, ads-like banners, pop-ups on load.

## 3. Screens, breakpoints and layout system

### 3.1 Layout tiers

| Tier        | Width     | Tailwind         | Columns             | Page padding    | Gutter |
| ----------- | --------- | ---------------- | ------------------- | --------------- | ------ |
| Small       | 320–767   | base, `sm` (640) | 4                   | 16 (24 at ≥640) | 16     |
| Medium      | 768–1023  | `md`             | 8                   | 24              | 20     |
| Large       | 1024–1535 | `lg`, `xl`       | 12                  | 32              | 24     |
| Extra-large | ≥1536     | `2xl`            | 12 (content capped) | 32              | 24     |

- Containers: public `max-w-[1200px]`, text pages `max-w-[720px]`, admin content `max-w-[1440px]`; always centered. Ultra-wide screens never stretch lines past ~75 characters of body text.
- Design reference widths: **1440, 1024, 768, 390, 360**. Must also work at **320** and **1920+**.
- Touch vs pointer: use `@media (hover: hover)` for hover effects; touch targets ≥44 px always.
- Safe areas: bottom bars add `padding-bottom: env(safe-area-inset-bottom)`.
- Orientation: landscape phones (height < 500) must not hide primary action behind sticky bars; sticky bars become static.
- Zoom: layout holds at 200% text zoom and 400% page zoom (reflows to Small).

### 3.2 Spacing and rhythm

4 px base. Section vertical spacing: Small 32, Medium 48, Large 64. Card padding 16 (Small) / 20 (Large). Stack gaps: 8 (tight), 12, 16 (default), 24 (sections inside a page).

### 3.3 Responsive behavior rules (apply everywhere)

| Element          | Small                                 | Medium                         | Large                                                      |
| ---------------- | ------------------------------------- | ------------------------------ | ---------------------------------------------------------- |
| Public nav       | logo, search icon, theme, menu sheet  | logo, inline search, login     | logo, inline search (`/` hint), links, theme, login/avatar |
| Admin nav        | top bar + **bottom nav (5)**          | **icon rail (72px)** + top bar | **sidebar (264, collapsible to 72)** + top bar             |
| Lists of records | cards                                 | cards (2 col) or table         | `DataTable`                                                |
| Filters          | button → bottom sheet, chips row      | chips + popovers               | sidebar or inline bar                                      |
| Forms            | single column, sticky action bar      | single column, wider           | form + sticky summary aside where useful                   |
| Dialogs          | bottom sheet (drag handle)            | centered dialog                | centered dialog or right drawer (admin)                    |
| Pagination       | numbered links (compact) + "আরও দেখুন" | numbered                       | numbered + page size                                       |
| Download action  | sticky bottom bar                     | inline card                    | sticky aside card                                          |

## 4. Design tokens (Tailwind 4)

Single source: `src/styles/globals.css`. Components use **only** these.

### 4.1 Colors

```css
@import "tailwindcss";
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

:root {
  --bg: #ffffff;
  --surface: #f6f8fb;
  --surface-2: #eef2f7;
  --border: #e2e8f0;
  --text: #0f172a;
  --text-muted: #475569;
  --primary: #2554c7;
  --primary-contrast: #ffffff;
  --primary-soft: #e8eefc;
  --accent: #f5a524;
  --accent-soft: #fef1d6;
  --success: #15803d;
  --success-soft: #e3f4e8;
  --warning: #b45309;
  --warning-soft: #fcefd9;
  --danger: #b91c1c;
  --danger-soft: #fbe4e4;
  --overlay: rgb(15 23 42 / 0.5);
  --shadow-1: 0 1px 2px rgb(15 23 42/0.06), 0 6px 16px rgb(15 23 42/0.07);
  --shadow-2: 0 12px 32px rgb(15 23 42/0.16);
}
[data-theme="dark"] {
  --bg: #0b1220;
  --surface: #131c2e;
  --surface-2: #1a2438;
  --border: #26324a;
  --text: #e8edf7;
  --text-muted: #9aa7bf;
  --primary: #7c9cf5;
  --primary-contrast: #0b1220;
  --primary-soft: #1a2850;
  --accent: #f5b84b;
  --accent-soft: #3a2c0c;
  --success: #4ade80;
  --success-soft: #12301f;
  --warning: #fbbf24;
  --warning-soft: #3a2a0c;
  --danger: #f87171;
  --danger-soft: #3c1717;
  --overlay: rgb(0 0 0 / 0.6);
  --shadow-1: 0 1px 2px rgb(0 0 0/0.4), 0 6px 16px rgb(0 0 0/0.35);
  --shadow-2: 0 12px 32px rgb(0 0 0/0.55);
}
```

Verify every text/background pair with a contrast checker (4.5:1; 3:1 for ≥24 px). Soft backgrounds carry the **full-strength token as text color**, never grey.

### 4.2 Tailwind theme mapping

```css
@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-border: var(--border);
  --color-text: var(--text);
  --color-text-muted: var(--text-muted);
  --color-primary: var(--primary);
  --color-primary-contrast: var(--primary-contrast);
  --color-primary-soft: var(--primary-soft);
  --color-accent: var(--accent);
  --color-accent-soft: var(--accent-soft);
  --color-success: var(--success);
  --color-success-soft: var(--success-soft);
  --color-warning: var(--warning);
  --color-warning-soft: var(--warning-soft);
  --color-danger: var(--danger);
  --color-danger-soft: var(--danger-soft);

  --radius-control: 8px;
  --radius-card: 12px;
  --radius-panel: 16px;
  --shadow-1: var(--shadow-1);
  --shadow-2: var(--shadow-2);

  --font-sans: var(--font-bn), var(--font-en), system-ui, sans-serif;
  --font-latin: var(--font-en), system-ui, sans-serif;

  --text-display: clamp(1.75rem, 1.1rem + 2.6vw, 3rem);
  --text-display--line-height: 1.25;
  --text-h1: clamp(1.5rem, 1.2rem + 1.2vw, 2rem);
  --text-h1--line-height: 1.3;
  --text-h2: clamp(1.25rem, 1.1rem + 0.6vw, 1.5rem);
  --text-h2--line-height: 1.4;
  --text-h3: 1.125rem;
  --text-h3--line-height: 1.5;
  --text-body: 1rem;
  --text-body--line-height: 1.7;
  --text-small: 0.875rem;
  --text-small--line-height: 1.55;
  --text-caption: 0.75rem;
  --text-caption--line-height: 1.5;

  --ease-out-soft: cubic-bezier(0.2, 0.8, 0.2, 1);
}
```

Usage examples: `bg-surface`, `text-text-muted`, `bg-primary-soft text-primary`, `rounded-card`, `shadow-1`, `text-display`, `text-small`.

### 4.3 Type rules

Fonts: Noto Sans Bengali (via `next/font`, subset `bengali`+`latin`, weights 400/500/700) and Inter for Latin/digits-in-codes. Bengali: min 16 px for reading text, line-height ≥1.6, never uppercase/italic/letter-spaced. Course codes use `font-latin` with `tabular-nums`. Digits: Bengali digits in running text via `formatNumberBn()` (`Intl.NumberFormat("bn-BD")`), Latin digits in codes, years in badges, and inputs.

### 4.4 Faculty tints (department monograms)

Six pairs, assigned by `faculty.sort_order % 6` (departments with no faculty use #6).

| #   | Light bg / fg     | Dark bg / fg      |
| --- | ----------------- | ----------------- |
| 1   | #e8eefc / #2554c7 | #1a2850 / #7c9cf5 |
| 2   | #ddf3f0 / #0f766e | #0f3430 / #5eead4 |
| 3   | #ede9fd / #5b3fd1 | #2a2250 / #b4a4f8 |
| 4   | #fbe6ee / #be2a5b | #3e1a29 / #f59bb8 |
| 5   | #fcefd9 / #b45309 | #3a2a0c / #fbbf24 |
| 6   | #e9edf2 / #475569 | #1e2738 / #9aa7bf |

Expose as `--tint-1-bg/--tint-1-fg` … in CSS; component picks `style={{background:"var(--tint-n-bg)"}}`.

### 4.5 Motion tokens

`--dur-fast:120ms` (hover, press) · `--dur-base:180ms` (menus, tabs) · `--dur-slow:280ms` (sheets, page-section fade). Easing `--ease-out-soft`. `prefers-reduced-motion: reduce` → durations 0, no transforms, no skeleton shimmer (static tint).

### 4.6 Z-index scale

content 0 · sticky bars 30 · header 40 · dropdowns/popovers 50 · dialogs/sheets 60 · toasts 70.

## 5. Global patterns

- **Shells:** `(public)` layout = `SiteHeader` + `<main>` + `SiteFooter`. `admin` layout = shell by tier (§3.3). Auth pages use a minimal layout (§ UI_SCREENS).
- **Theme:** `next-themes`; toggle in header and account; default "system"; remembered.
- **Loading architecture:** page shell prerenders; data-dependent regions are small server components inside `<Suspense>` with a **skeleton that has the same dimensions** as the final content (no layout shift).
- **Errors:** `error.tsx` per segment (friendly Bengali message + retry + home link), `not-found.tsx` with search box, global offline notice.
- **Navigation feedback:** top progress bar (thin, `bg-primary`) on route changes; buttons show pending state.
- **Scroll:** `scroll-padding-top` = header height; restore scroll on back; anchors animate unless reduced motion.
- **Focus:** visible 2 px `ring-primary` with 2 px offset on every interactive element; focus returns to trigger when overlays close.
- **Language:** `<html lang="bn">`; English runs wrapped with `lang="en"`. All strings from `src/lib/messages.ts`.
- **Sticky bars:** at most one sticky bottom element at a time. Admin forms/steppers hide the bottom nav ("focus mode") and show their own action bar.
- **Keyboard shortcuts (large screens only, never required):** `/` focus search · `g` then `d` dashboard (admin) · in review: `j/k` next/prev, `a` approve, `r` return. Show a "?" help popover listing them.
- **Print:** question page prints cleanly (hide nav, shows title/meta). Admin has no print styles.

## 6. Component specifications

Build in `src/components/ui` (primitives, shadcn-based) and `src/components/shared`. Each component ships with all listed states, keyboard behavior and a Vitest/Playwright check.

| Component                          | Spec                                                                                                                                                                                                                                                                                                                                   | States and interaction                                                                                                                                                                                                           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Button**                         | Variants: primary, secondary (border), ghost, destructive, link. Sizes: `lg` 48 (Small default), `md` 40, `sm` 32 (admin tables only, ≥44 touch area via padding). Radius `control`. Icon left/right slot.                                                                                                                             | hover: primary → 92% opacity, secondary → `surface`; active: `scale(.98)`; focus ring; **loading** (spinner replaces icon, label becomes pending text, `aria-busy`, width locked); disabled (50%, reason text/tooltip).          |
| **IconButton**                     | 44×44 min, `aria-label` required (lint rule).                                                                                                                                                                                                                                                                                          | same as button.                                                                                                                                                                                                                  |
| **Input / Textarea / Select**      | Label above, optional hint under label, error under field with icon, 48 px (Small) / 44 px (Large), font 16 px. Leading/trailing icon slots.                                                                                                                                                                                           | focus: border `primary` + 4 px `primary-soft` glow; error: border `danger`; valid-after-blur: subtle check (only for email/phone); password field: show/hide toggle, caps-lock warning. Errors validate on blur, then on change. |
| **SearchField**                    | Variants: `hero` (56 px, radius `panel`, shadow-1), `header` (40 px), `overlay` (full-screen on Small). Behavior in §6.1.                                                                                                                                                                                                              | keyboard `/`, ↑/↓, Enter, Esc; clear button; recent searches.                                                                                                                                                                    |
| **Combobox**                       | shadcn `Popover` + `Command`. Large: popover (max-h 320). Small: bottom sheet with sticky search.                                                                                                                                                                                                                                      | type-ahead, highlight matches, async loading row, empty row with "create new" action when allowed, multi-select variant with chips.                                                                                              |
| **Switch / Checkbox / Radio-card** | 44 px hit area. Radio-card used for exam kind / program choice (selected = `primary-soft` bg + primary border + check).                                                                                                                                                                                                                | space/enter toggles; group arrow-keys.                                                                                                                                                                                           |
| **Tabs**                           | Underline style; active underline slides (`transform`, 180 ms). Small: horizontal scroll with edge fade, active tab scrolls into view.                                                                                                                                                                                                 | arrow keys; URL-synced (`?tab=`) where content is shareable.                                                                                                                                                                     |
| **Chip (filter)**                  | 36 px pill; selected = `primary-soft` bg, primary text, ✓; removable chip has `×`.                                                                                                                                                                                                                                                     | toggles with `aria-pressed`; "Clear all" appears when ≥1 active.                                                                                                                                                                 |
| **Badge**                          | 24 px pill, 12 px text. Tones: neutral, primary, success, warning, danger (all `*-soft` bg + full-strength text + border at 30%). Status badges always icon + label.                                                                                                                                                                   | static.                                                                                                                                                                                                                          |
| **StatusBadge**                    | draft (neutral, Circle) · in_review (warning, Clock) · published (success, CheckCircle) · rejected (danger, XCircle) · unpublished (neutral dashed, CircleSlash). Lives in `shared/`.                                                                                                                                                  | —                                                                                                                                                                                                                                |
| **FormatChip**                     | PDF (danger-soft), Word (primary-soft), Markdown (success-soft) with file icon; shows only existing formats.                                                                                                                                                                                                                           | —                                                                                                                                                                                                                                |
| **Card**                           | Rest: `bg-bg`, 1 px border, radius `card`. Interactive card: hover/focus-visible (pointer devices) → `shadow-1`, border `primary/40`, title color primary, `translateY(-2px)`; press → back down. Whole card is a link; inner buttons are separate targets (stretched-link pattern).                                                   | —                                                                                                                                                                                                                                |
| **QuestionCard**                   | Title (course name, 2 lines), code badge (latin), year + session badges, FormatChips, size, **DownloadButton compact**.                                                                                                                                                                                                                | Skeleton variant.                                                                                                                                                                                                                |
| **DepartmentTile**                 | Monogram well 48×48 (tint), name (BN, 1–2 lines), EN name small muted, question count, chevron.                                                                                                                                                                                                                                        | hover as Card.                                                                                                                                                                                                                   |
| **StatCard (admin)**               | Icon in `primary-soft` well, label, big number (count-up 600 ms once, none if reduced motion), optional link.                                                                                                                                                                                                                          | Skeleton variant; zero state shows "০" not a dash.                                                                                                                                                                               |
| **DataTable**                      | Sticky header, row hover, density toggle (comfortable 56 / compact 44), column visibility, sortable headers (`aria-sort`), row checkbox + bulk bar (slides up), row actions in `⋯` menu, empty state, loading skeleton rows, horizontally scrollable inside its container only. Based on `@tanstack/react-table` **[owner approval]**. | URL-synced sort/filter/page.                                                                                                                                                                                                     |
| **Pagination**                     | `<nav>` with real links: prev, first, window of 5, last, next; page-size select (Large). Small: compact "‹ ৩ / ১২ ›" + "আরও দেখুন" link-button that loads next page appended.                                                                                                                                                           | focus-visible rings; `rel=prev/next`.                                                                                                                                                                                            |
| **Breadcrumb**                     | Large: full path. Small: `… › parent › current`, current truncated with ellipsis. `aria-current="page"`. Matches JSON-LD.                                                                                                                                                                                                              | —                                                                                                                                                                                                                                |
| **Dialog / Sheet / Drawer**        | Large: centered dialog (max-w 512) or right drawer 480 (admin forms). Small: bottom sheet (max-h 90dvh, drag handle, drag-down to close, backdrop tap closes unless form dirty → confirm).                                                                                                                                             | focus trap, Esc, scroll lock, return focus; entry 280 ms translateY.                                                                                                                                                             |
| **Toast**                          | Sonner. Bottom-center Small, bottom-right Large. Success 3 s; error persistent with close; action button ("পূর্বাবস্থায়") for undoable actions.                                                                                                                                                                                           | `aria-live`.                                                                                                                                                                                                                     |
| **Alert / Banner**                 | Inline banner tones (info/warning/danger/success) with icon, title, action. Used for: unverified email, maintenance, import errors.                                                                                                                                                                                                    | dismissible where safe.                                                                                                                                                                                                          |
| **Skeleton**                       | Same size/radius as target, `surface-2` base, shimmer 1.4 s (disabled for reduced motion).                                                                                                                                                                                                                                             | —                                                                                                                                                                                                                                |
| **EmptyState**                     | Soft icon well (64 px), title, one-line reason, primary action. Illustrations optional, SVG <5 KB.                                                                                                                                                                                                                                     | —                                                                                                                                                                                                                                |
| **Stepper**                        | Large: vertical rail with numbered/checked nodes + step titles + summary under completed steps. Small: compact horizontal (circles + current label), `aria-current="step"`; completed steps tappable to go back.                                                                                                                       | —                                                                                                                                                                                                                                |
| **Dropzone / FileRow**             | Dashed `panel` zone, drag-over state (`primary-soft` bg + border primary), "ফাইল বাছুন" button, camera/files picker on mobile. `FileRow`: icon, name (truncate middle), size, **progress bar**, validation checklist (type, size, readable, not duplicate) each with ✓/✗/spinner, remove, replace.                                      | errors announced `role="alert"`.                                                                                                                                                                                                 |
| **PdfViewer (admin)**              | `<iframe>` of the admin-only preview route with toolbar: open in new tab, download original (admin only, logged), page count if known. iOS/Safari fallback: show first-page image + "নতুন ট্যাবে খুলুন". Lazy-loaded.                                                                                                                      | —                                                                                                                                                                                                                                |
| **Avatar + Menu**                  | 36 px circle (initial on `primary`), menu: নাম/ইমেইল, প্রোফাইল, ডাউনলোড ইতিহাস, থিম, লগআউট.                                                                                                                                                                                                                                             | roving focus.                                                                                                                                                                                                                    |
| **Meter (download limit)**         | Thin progress bar "আজ ১২/৫০", turns `warning` at 80%, `danger` at 100%.                                                                                                                                                                                                                                                                | `role="meter"`.                                                                                                                                                                                                                  |
| **Footer**                         | Large: brand + 3 link columns + small print. Small: brand, links stacked in 2 cols. Links: about, privacy, terms, contact.                                                                                                                                                                                                             | —                                                                                                                                                                                                                                |

### 6.1 Search behavior (build exactly)

- Debounce 200 ms; query ≥1 char; cancel in-flight requests; show inline spinner after 300 ms.
- Normalize before searching: trim, collapse spaces, convert Bengali digits to Latin, strip `-_.` in code-like tokens (`eco-101`, `ECO101` → match `ECO 101`).
- Dropdown groups (max 3 each): **কোর্স**, **বিভাগ**, **প্রশ্ন**; each row shows highlighted match, code badge, and context (department/year).
- Empty query on focus: recent searches (localStorage, max 5, per-item remove, "সব মুছুন") + popular departments.
- No results: friendly message + suggestion chips (popular codes) + "বিভাগ ব্রাউজ করুন".
- Keyboard: `/` focuses (when not typing), ↑/↓ move, Enter opens highlighted or goes to `/search?q=`, Esc closes/clears, Tab leaves. ARIA combobox pattern with `aria-activedescendant`.
- Small screens: tapping the header search icon opens a **full-screen overlay** with autofocus input, results below, cancel button.

### 6.2 Download button behavior

States exactly as in `DESIGN.md` §6 (guest, unverified, ready, in progress, done, daily limit, error, future paid). Additional rules:

- In progress: button width locked, indeterminate progress bar inside, label "ফাইল তৈরি হচ্ছে…", 60 s timeout → error state.
- After success: label stays "আবার ডাউনলোড", toast "ডাউনলোড শুরু হয়েছে", the daily meter updates optimistically.
- Guest click goes to `/login?next=<current path>`; after login the page opens with the button focused and a one-time hint "এখন ডাউনলোড করতে পারবেন".
- Delivery mechanism (decide in task B3 and document in `CONVENTIONS.md`): recommended = POST returns a **single-use, 30-second URL**; browser navigates to it; server authenticates, watermarks, streams. Avoids blob-download quirks on iOS Safari.

## 7. Content and microcopy rules

- Friendly, short, no blame, ends with next step. All text in `messages.ts`, keys grouped by page.
- Numbers: `formatNumberBn`; dates: `Intl.DateTimeFormat("bn-BD", {dateStyle:"medium"})`; relative time ("৩ ঘণ্টা আগে") via `Intl.RelativeTimeFormat("bn")`.
- Counts need plural-free phrasing ("প্রশ্ন: ১২টি").
- Placeholder data never fabricated in production UI; empty states instead. Home stat strip appears only when counts are real and ≥ a threshold set in settings.

## 8. Accessibility (WCAG 2.2 AA)

Everything in `DESIGN.md` §10 plus: skip-to-content link; landmark per region; headings never skipped; tables have `caption`/`aria-label` and `scope`; live regions for search results count and toasts; dialogs labelled; drag interactions always have a button alternative; target size ≥24×24 minimum, **44×44 for primary touch**; no motion required to understand state; form errors summarized at top on submit with links to fields; focus never trapped except in overlays; test with keyboard only and with a screen reader (NVDA/TalkBack) once per phase.

## 9. Performance and rendering rules

- Public JS < 170 KB gzip. Admin may be heavier but each admin route lazy-loads heavy parts (`PdfViewer`, charts).
- Images via `next/image`, explicit sizes, WebP/AVIF, `priority` only for the hero LCP element (there is no hero image: LCP is the heading, keep it text).
- Fonts: `next/font`, subset, `display: swap`, preloaded; no external font CDNs.
- Public data: `"use cache"` with `cacheLife("hours")`; `cacheTag("questions")`, `cacheTag("course:<id>")`; publishing a question calls `revalidateTag` for affected tags.
- No client component above the fold unless needed (search field is one).
- Lighthouse mobile ≥ 90 on home, department, course, question pages. Budgets: LCP < 2.5 s, CLS < 0.1, INP < 200 ms.

## 10. Libraries and files

Already present: Next, React, Tailwind 4, lucide-react, class-variance-authority, tailwind-merge, Zod, Prisma.
Proposed **[owner approval]**: `next-themes`, `sonner`, shadcn components (dialog, sheet, popover, command, tabs, dropdown-menu, tooltip, switch, checkbox, radio-group, select, textarea, label, skeleton, progress), `@tanstack/react-table`, `react-hook-form` + `@hookform/resolvers`. No chart library: the 14-day downloads chart is hand-written SVG. No animation library: CSS transitions only.

File layout additions:

```
src/components/ui/        shadcn primitives (button, input, dialog, sheet, ...)
src/components/shared/    search-field, combobox, data-table, pagination, breadcrumb,
                          status-badge, format-chip, empty-state, skeletons, dropzone,
                          file-row, stepper, meter, pdf-viewer
src/components/public/    site-header, site-footer, hero, department-tile, question-card,
                          course-card, download-button, related-questions
src/components/admin/     admin-shell, admin-sidebar, admin-rail, admin-bottom-nav,
                          stat-card, review-panel, ...
src/lib/format.ts         formatNumberBn, formatYearBn, formatBytes, formatDateBn, normalizeQuery
src/lib/messages.ts       all UI strings
```

## 11. Build plan (UI tasks with done conditions)

Each task: tests first where logic exists; end with the summary required by `CONVENTIONS.md`. Commit to `main`.

### Foundation (do once, before Phase 2 pages)

- **UI-0 Tokens and fonts.** `globals.css` per §4, `next/font`, `next-themes`, theme toggle. _Done:_ a `/dev/tokens` page (dev-only) shows every color, type size, radius, shadow in light and dark; no layout shift on theme toggle; build passes.
- **UI-1 Primitives.** Button, IconButton, Input family, Label, Badge, Chip, Card, Skeleton, Alert, Tooltip, Switch/Checkbox/Radio-card, Tabs, Dialog/Sheet/Drawer, Toast, EmptyState, Pagination, Breadcrumb. _Done:_ `/dev/components` gallery shows all states at 360 and 1440; keyboard test passes for dialog, tabs, menu.
- **UI-2 Format helpers.** `formatNumberBn`, `formatYearBn`, `formatBytes`, `formatDateBn`, `normalizeQuery` with unit tests (Bengali digits, code normalization). _Done:_ tests pass.
- **UI-3 Layout verification test.** Playwright spec that opens key routes at 320, 360, 390, 768, 1024, 1440, 1920 in light and dark, asserts **no horizontal overflow** (`scrollWidth <= clientWidth`), takes screenshots for review. _Done:_ runs locally with `npm run test:e2e`.

### Phase 2 — Admin (maps to PROJECT P2-*)

- **A1 Admin shell:** sidebar / rail / top bar / bottom nav, focus mode, route guard, avatar menu.
- **A2 Dashboard:** stat cards, review queue preview, recent activity, 14-day downloads SVG chart.
- **A3 Departments and Courses CRUD:** DataTable + drawers, live duplicate-code check, bulk "attach to departments".
- **A4 Offerings:** matrix (Large) + accordion (Small).
- **A5 CSV import wizard.**
- **A6 Question upload stepper** with draft autosave, live duplicate check, file validation checklist, progress.
- **A7 Review queue + review screen** with PdfViewer and shortcuts.
- **A8 Users, Managers, Settings, Audit.**
  _Done for each:_ layouts at three tiers match `UI_SCREENS.md`, all states (loading, empty, error, forbidden) exist, layout test (UI-3) covers the route, permission matrix test still passes.

### Phase 4 — Public site and account (maps to PROJECT Phase 4)

- **B1 Public shell + Home.**
- **B2 Department, program-year list, course pages.**
- **B3 Question page + DownloadButton (all states) + related.**
- **B4 Search (overlay, results page, suggestions API).**
- **B5 Auth pages redesign + Account area.**
- **B6 Static pages, 404/500/offline, footer, SEO metadata and JSON-LD.**
  _Done:_ Lighthouse mobile ≥ 90 on B1–B3, no horizontal overflow at all tiers, keyboard-only walkthrough of signup → download passes.

## 12. Definition of done for any UI task

- [ ] Matches the spec in `UI_SCREENS.md` at Large, Medium and Small
- [ ] Light and dark verified; contrast checked
- [ ] Loading, empty, error, forbidden/limit states built
- [ ] No hard-coded colors/sizes; only tokens and defined utilities
- [ ] Keyboard and screen-reader basics pass; focus visible; targets ≥44 px
- [ ] No layout shift; images sized; skeletons match
- [ ] Bengali copy from `messages.ts`; digits and ordinals formatted
- [ ] Layout test (UI-3) green; `lint`, `typecheck`, `test` green
- [ ] Task summary lists files changed, manual review points, how to verify

## 13. Rules for the AI

1. Read `UI_PLAN.md` plus only the relevant page in `UI_SCREENS.md`.
2. Do not invent new visual styles, colors, spacings or components; extend the system through §4 and §6 and say so.
3. Ask before adding any library not listed in §10.
4. Never export `dynamic` or `revalidate`; follow §1 #1 and §9.
5. If a requirement conflicts with accessibility, performance, or the security rules in `CONVENTIONS.md`, stop and ask.
