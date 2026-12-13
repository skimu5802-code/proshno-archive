# UI_SCREENS.md — proshnoarchive.com

Page-by-page specs. Always read together with `UI_PLAN.md` (tokens, components, rules). Layout tiers: **L** = Large ≥1024, **M** = Medium 768–1023, **S** = Small <768. Every page also needs: loading skeleton, empty state, error state, and correct `<title>`/meta (public pages) or `noindex` (auth, account, admin).

Legend: `[C]` = component from UI_PLAN §6. Strings shown are examples; real text goes into `messages.ts`.

---

# PART A — PUBLIC SITE

## A0. Public shell

**SiteHeader** (sticky, 64 px L / 56 px S, `bg-bg/85` + backdrop blur, bottom border appears after scroll)

- L: logo (wordmark "প্রশ্ন আর্কাইভ" + small paper icon) · `SearchField header` (max 480, shows `/` hint) · links: বিভাগ, সাম্প্রতিক · theme toggle · `লগইন` (secondary) + `সাইন-আপ` (primary) or Avatar menu.
- M: logo · inline search (flex) · theme · login (icon+text) / avatar.
- S: logo · search icon (opens overlay) · theme · menu icon → right sheet (বিভাগ, সাম্প্রতিক, লগইন/সাইন-আপ or account links, about/contact).
- Unverified-email users see a slim `Alert` banner under the header on every page: "ইমেইল যাচাই করুন, নইলে ডাউনলোড করা যাবে না" + "আবার পাঠান".

**SiteFooter:** L: brand block (one-line description) + columns (ব্রাউজ: বিভাগ/সাম্প্রতিক; সাহায্য: about/contact; আইনি: privacy/terms) + bottom line "© ২০২৬ প্রশ্ন আর্কাইভ. জাতীয় বিশ্ববিদ্যালয়ের সাথে সম্পর্কিত নয়" (disclaimer text confirmed by owner). S: stacked, links in 2 columns.

---

## A1. Home `/`

Purpose: get the student to search or pick a department within 5 seconds.

**L layout (reference)**

```
┌ Header ────────────────────────────────────────────────────────────┐
├ Hero (gradient top: primary-soft → bg, 520 px tall) ────────────────┤
│  [7 cols] Display H1: "কোন প্রশ্ন খুঁজছেন?"                          │
│           sub (muted, 1–2 lines)                                     │
│           SearchField hero (56 px) + hint "যেমন: ECO 101"            │
│           popular chips: ECO 101 · ACC 101 · ...  (from real data)   │
│  [5 cols] decorative "stacked papers" SVG (aria-hidden)              │
├ Program shortcuts: 4 cards (অনার্স | ডিগ্রি | মাস্টার্স প্রিলি | ফাইনাল)│
├ আপনার বিভাগ / সব বিভাগ: filter box + DepartmentTile grid (4 cols)   │
├ সাম্প্রতিক প্রশ্ন: QuestionCard grid (3 cols) + "সব দেখুন →"         │
├ কীভাবে কাজ করে: 3 steps (খুঁজুন → লগইন করুন → ডাউনলোড করুন)           │
├ Footer ─────────────────────────────────────────────────────────────┤
```

- **M:** hero single column (illustration hidden), program shortcuts 2×2, tiles 3 cols, recent cards 2 cols.
- **S:** hero H1 28 px, search 56 px full width; popular chips in one horizontally scrollable row; program shortcuts as 2×2 compact tiles; departments as 2-col compact tiles (first 8) + "সব বিভাগ দেখুন" opens a bottom sheet with filterable list; recent cards 1 col (show 5, "আরও দেখুন" link); how-it-works becomes a vertical timeline.
- **Logged-in with profile department:** first block becomes "আপনার বিভাগ: <tile> + ১ম–৪র্থ বর্ষ quick links".
- **Stat strip** (published questions, departments, courses) between hero and shortcuts: only if counts exceed the threshold setting.

Interactions: tile and card hover lift; search is the only client component above the fold; department filter box filters tiles instantly client-side (name BN/EN, code); popular chips jump to the course page.
States: tiles/cards skeletons; zero published questions → hide "recent" and show EmptyState "শীঘ্রই প্রশ্ন যুক্ত হচ্ছে" (only before launch content exists).

---

## A2. Search results `/search?q=&dept=&program=&year=&exam=&page=`

- **L:** left filter sidebar (280 px: বিভাগ combobox, প্রোগ্রাম radio, বর্ষ chips, পরীক্ষার সাল range/select, ফরম্যাট checkboxes) + results column (count + sort select: প্রাসঙ্গিকতা / নতুন / বেশি ডাউনলোড) + `QuestionCard` list.
- **M:** filters collapsed behind "ফিল্টার" popover; results 2-col grid.
- **S:** sticky bar with search field + "ফিল্টার (২)" button → bottom sheet (apply/clear); active filters as removable chips row; results 1 col; pagination = compact numbered links + "আরও দেখুন".
- Results are grouped when query matches a course exactly: top "কোর্স" card with link to course page, then questions.
- Empty: message + suggestion chips + department browse. URL holds all state; page is `noindex` when `q` present.

---

## A3. Department `/department/[slug]`

- Header block: large monogram tile (64 px), BN name (H1), EN name muted, faculty badge, counts (কোর্স, প্রশ্ন).
- **Program tabs** (অনার্স | ডিগ্রি | মাস্টার্স …; only programs that have offerings), URL-synced.
- **Year grid** (for selected program): cards "১ম বর্ষ", "২য় বর্ষ"… each with course count and question count, link to program-year page. L: 4 cols, M: 2 cols, S: 1 col (full-width cards, chevron).
- "জনপ্রিয় কোর্স": top 6 by downloads as compact rows.
- Empty program: "এই প্রোগ্রামে এখনো কোর্স যুক্ত হয়নি".

## A4. Program-year `/department/[slug]/[program]/[year]`

- Breadcrumb + context header "অর্থনীতি › অনার্স › ১ম বর্ষ".
- Controls row: in-page search ("কোর্স খুঁজুন"), semester chips (সব / ১ম / ২য়) if semesters exist, sort (কোড / বেশি প্রশ্ন).
- **CourseCard grid:** L 3 cols, M 2 cols, S 1 col. Card: course name (BN, 2 lines), EN name muted, code badge, credit badge, "১২টি প্রশ্ন" with latest year, chevron.
- Pagination when > 24 courses.

## A5. Course `/course/[code]`

```
L:
┌ Breadcrumb ─────────────────────────────────────────┐
├ Course header: name BN/EN, code, credit               │
│   "যেসব বিভাগে আছে": department chips (links)         │
├ main (8 cols) ───────────────┬ aside (4 cols, sticky) ┤
│ Year selector: pills সব|২০২৪|২০২৩… │ Course info card   │
│ Question rows (see below)     │ "একই বর্ষের অন্য কোর্স" │
```

- **Question row** (not full card, denser): year (large), session, kind badge (regular/improvement/special), variant, FormatChips, size, compact DownloadButton. Whole row links to question page.
- Year pills scroll horizontally on S; selecting filters the list (URL `?year=`), "সব" shows all grouped by year with sticky year headings.
- M: aside moves below list. S: aside becomes accordion "কোর্সের তথ্য".
- Empty: "এই কোর্সের প্রশ্ন এখনো যুক্ত হয়নি" + (later) "অনুরোধ করুন".

## A6. Question `/question/[slug]`

```
L:
┌ Breadcrumb ───────────────────────────────────────────────┐
├ main (8 cols) ─────────────────────┬ DownloadCard (4, sticky) ┤
│ H1: course name + "২০২২ প্রশ্ন"     │ ┌─────────────────────┐ │
│ badges: code · session · kind       │ │ [PDF ডাউনলোড (২.১ MB)]│ │
│ Info list (প্রোগ্রাম, বর্ষ, বিভাগ…)    │ │ Word / Markdown links │ │
│ Preview area (phase 2: page-1 image;│ │ Meter: আজ ১২/৫০       │ │
│  now: soft placeholder with icon)   │ │ note: watermark       │ │
│ Related: অন্য সালের প্রশ্ন (chips)   │ └─────────────────────┘ │
│ Related: একই বর্ষের অন্য কোর্স (cards)│                         │
```

- **M:** DownloadCard inline below the header (not sticky); related below.
- **S:** content stacked; **sticky bottom bar** holds the primary DownloadButton (+ "অন্যান্য ফরম্যাট" opening a small sheet for Word/MD). Bar sits above safe area; hides when the soft keyboard is open.
- DownloadButton states per UI_PLAN §6.2. Guest sees a short benefit line: "ফ্রি অ্যাকাউন্ট খুলে সব প্রশ্ন ডাউনলোড করুন".
- Unpublished/missing question: friendly 404 with links to the course.
- SEO: H1 contains course name + year; JSON-LD LearningResource + Breadcrumb; canonical.

## A7. Recent `/recent`

Paginated QuestionCard grid sorted by `published_at`, filter by program. Same card/grid rules as search.

## A8. Static pages (`/about`, `/privacy`, `/terms`, `/contact`)

720 px prose layout, H1, readable typography, last-updated date. Contact: simple form (name, email, message, optional question link) with rate limit and success state.

## A9. System pages

- **404:** big code-like "৪০৪", message, SearchField, links to home and popular departments.
- **500/error:** friendly message, retry button, support link; no technical details.
- **Offline (PWA):** "ইন্টারনেট নেই" with retry; previously visited pages remain if cached.
- **Maintenance banner:** top `Alert` controlled by a setting (future).

---

# PART B — AUTH AND ACCOUNT

## B1. Auth layout (login, signup, forgot, reset, verify)

- **L:** split screen. Left (45%): brand panel with primary gradient, logo, headline "আপনার পরীক্ষার প্রশ্ন, এক জায়গায়", 3 benefits with check icons (free, all departments, mobile friendly), decorative SVG. Right: form card (max 420) vertically centered, "← হোমে ফিরুন" link top-left.
- **M:** centered card (max 440) on `surface` background, small brand header.
- **S:** no card border, full-width form on `bg`, logo top, sticky nothing; primary button full width at the bottom of the form (not fixed).

Common form behavior: labels above; inline validation on blur; submit button shows pending; server errors in an `Alert` at top of form (`role="alert"`) and field errors under fields; first invalid field focused; `autocomplete` attributes correct; password toggle; caps-lock warning.

**Signup:** name, email, mobile (hint "যাচাই করা হয় না"), password (+ strength meter, 8+ chars), terms microcopy, Google button (only if enabled) with "অথবা" divider. Optional profile fields are _not_ here. After success → "ইমেইল পাঠানো হয়েছে" screen with resend (60 s countdown) and "ইমেইল বদলান".
**Login:** email, password, "পাসওয়ার্ড ভুলে গেছেন?", Google button, signup link; preserves `next`.
**Forgot password:** email → same success message regardless of account existence.
**Reset password:** new password + confirm, token problems show "লিংকের মেয়াদ শেষ" with request-new action.
**Verify email:** states: verifying (spinner) → success (check, auto-redirect in 3 s to `next` or account, plus button) → expired/invalid (resend form).
**Admin login** (`/admin/login`): same layout, shows a lock badge; second step TOTP: 6 input boxes with auto-advance, paste support, "রিকভারি কোড ব্যবহার করুন" link, rate-limit message with countdown.

## B2. Account `/account` (noindex)

- **L:** page header (avatar, name, email + verified badge) · left vertical tabs (প্রোফাইল, ডাউনলোড ইতিহাস, নিরাপত্তা, পছন্দ) · content card.
- **M:** tabs become a horizontal scrollable segmented control above content.
- **S:** same segmented control, full-width cards.
- **প্রোফাইল:** name, mobile (badge "অযাচাইকৃত"), department combobox, year select, college name. Save button disabled until dirty; success toast.
- **ডাউনলোড ইতিহাস:** list (date, question, format, re-download button), pagination, empty state. Shows `Meter` for today's limit.
- **নিরাপত্তা:** change password, active sessions list with "এই ডিভাইস" label and revoke buttons, "সব জায়গা থেকে লগআউট". Super admin: 2FA status, regenerate recovery codes (confirm dialog).
- **পছন্দ:** theme (লাইট/ডার্ক/সিস্টেম).
- Unverified banner with resend at top.

---

# PART C — ADMIN PANEL

## C0. Admin shell

- **L (≥1024):** sidebar 264 px (collapsible to 72 icon-only, state remembered), top bar 64 px (page title + breadcrumb left; global quick-search, theme, avatar right). Sidebar groups: ওভারভিউ (ড্যাশবোর্ড), কন্টেন্ট (প্রশ্ন, রিভিউ [count badge], নতুন আপলোড, কোর্স, বিভাগ, অফারিং, আমদানি), ব্যবহারকারী (ব্যবহারকারী, ম্যানেজার), সিস্টেম (সেটিংস, অডিট লগ). Content managers see only প্রশ্ন, নতুন আপলোড, তাঁদের বিভাগের কোর্স.
- **M (768–1023):** icon rail 72 px with tooltips, top bar.
- **S (<768):** top bar 56 px + **bottom nav** (ড্যাশবোর্ড, প্রশ্ন, আপলোড [raised], কন্টেন্ট, আরও). "কন্টেন্ট" opens a sheet (কোর্স, বিভাগ, অফারিং, আমদানি); "আরও" opens a sheet (ব্যবহারকারী, ম্যানেজার, সেটিংস, অডিট, থিম, লগআউট). Forms and the stepper hide the bottom nav (focus mode).
- Page header pattern: title (H1), optional description, primary action right (L) / full-width below (S).
- Role guard on every route; forbidden view = friendly "অনুমতি নেই" page.

## C1. Dashboard `/admin`

- **L:** row of 4 `StatCard` (প্রকাশিত প্রশ্ন, রিভিউয়ের অপেক্ষায় [warning tone, links to queue], আজকের ডাউনলোড, সক্রিয় শিক্ষার্থী [30 days]); below: left 8 cols **"রিভিউয়ের অপেক্ষায়"** list (5 items with approve/return quick actions), right 4 cols **"সাম্প্রতিক কার্যক্রম"** (audit feed); full-width **"গত ১৪ দিনের ডাউনলোড"** SVG bar chart (hover tooltip, keyboard focusable bars, table fallback for screen readers).
- **M:** stat cards 2×2, sections stacked.
- **S:** stat cards 2×2 compact, then review queue first (it is the main task), activity collapsed into "আরও দেখুন".
- Manager dashboard: own drafts, returned items ("ফেরত এসেছে" highlighted), own upload counts.

## C2. Questions list `/admin/questions`

- Header: "প্রশ্নাবলী" + "নতুন আপলোড" primary.
- Filter bar (sticky on scroll): search, status (multi chips), department combobox, program, exam year, uploader (admin only), date range. Active filters shown as chips; state in URL.
- **L:** `DataTable` columns: ☐, কোর্স (name + code), পরীক্ষা (year · session · variant), স্ট্যাটাস, ফাইল (FormatChips), আপলোডার, তৈরি, ⋯. Row click opens detail drawer (right, 520 px) with metadata, file list, history, actions; "পূর্ণ পাতা" link. Bulk bar: submit for review (manager) / approve, unpublish (admin).
- **M:** table with fewer columns (course, status, ⋯) and drawer.
- **S:** cards (course, code · year, StatusBadge, uploader · date, actions row: দেখুন, সম্পাদনা). Filters in bottom sheet.
- Detail page `/admin/questions/[id]`: header with status + actions, tabs (তথ্য, ফাইল, ইতিহাস). Draft/returned: edit; published: files replace-in-place with confirm.

## C3. Upload stepper `/admin/questions/new`

Focus mode (no bottom nav). A draft is created after step 1 and **autosaved**; leaving shows "ড্রাফট সংরক্ষিত" and resumes later.

**L:** three columns: vertical `Stepper` rail (240) · form (max 640) · sticky "সারাংশ" card (320) that fills in as the user progresses (course, exam, files, status of checks).
**M:** horizontal stepper on top, form full width, summary collapses under the form.
**S:** compact stepper (circles + current step title), form, **sticky bottom action bar** (পিছনে / পরের ধাপ), summary visible only in step 4.

1. **কোর্স:** course combobox (type code or name, shows code badge + dept chips); "নতুন কোর্স তৈরি করুন" opens drawer/sheet (code with live normalization preview "ECO 101 → ECO101", names, credit; duplicate warning links to existing). Manager sees only courses of assigned departments.
2. **পরীক্ষা:** exam year (select, newest first), session (auto-suggested from year, editable `YYYY-YY`), kind as radio-cards (নিয়মিত / ইমপ্রুভমেন্ট / বিশেষ), "অ্যাডভান্সড" collapsible with variant. **Live duplicate check** after selection: if the same course+exam+variant exists, show warning card with link to it and disable "পরের ধাপ".
3. **ফাইল:** PDF Dropzone (required) + two optional rows (Word, Markdown). Each `FileRow` runs checks with live checklist: ফাইলের ধরন ✓ · সাইজ ✓ · পড়া যায় ✓ · ডুপ্লিকেট নয় ✓ (same-hash warning, not blocking, shows where). Upload progress bar, cancel, replace. Errors are specific ("এই PDF পাসওয়ার্ড দেওয়া").
4. **জমা:** summary + checklist; manager: "রিভিউয়ের জন্য জমা দিন"; super admin: choice "সরাসরি পাবলিশ করুন" or "ড্রাফট রাখুন". After success: success screen with "আরেকটি আপলোড করুন" (keeps course/exam prefilled option) and "তালিকায় যান".

## C4. Review queue `/admin/review` and review screen `/admin/review/[id]`

- **Queue:** oldest first; L table (course, exam, uploader + dept, submitted time ago, wait-time badge turning warning after 3 days, actions), S cards. Keyboard: Enter opens.
- **Screen L:** split view. Left 60%: `PdfViewer` (toolbar: নতুন ট্যাবে খুলুন, আসল ফাইল ডাউনলোড [logged]). Right 40% (scrolls): metadata card, **review checklist** (কোর্স ও সাল মিলছে · পড়া যায় · সম্পূর্ণ · ডুপ্লিকেট নয়; checking all is not mandatory but is recorded), other formats, uploader note, history. Sticky bottom of right panel: **অনুমোদন (A)** primary · **ফেরত দিন (R)** destructive-outline → dialog requiring reason (10–500 chars) with quick-reason chips ("ফাইল অস্পষ্ট", "ভুল কোর্স/সাল", "অসম্পূর্ণ"). `J/K` prev/next in queue; after action auto-advances to next item with toast + undo (5 s for approve only if not yet published; otherwise unpublish).
- **M:** stacked: viewer (60vh) then panel.
- **S:** tabs [ফাইল | তথ্য]; actions in sticky bottom bar; "নতুন ট্যাবে খুলুন" prominent because inline PDF is unreliable on phones.

## C5. Departments `/admin/departments`

- Header + "নতুন বিভাগ". Search. **L table:** মনোগ্রাম, নাম (BN/EN), কোড, ফ্যাকাল্টি, ক্রম, সক্রিয় (Switch, optimistic), কোর্স সংখ্যা, ম্যানেজার সংখ্যা, ⋯. **S:** cards.
- Create/edit: right drawer (L/M) or full-screen sheet (S): ফ্যাকাল্টি (optional select), কোড, স্লাগ (auto from EN name, editable, uniqueness check), নাম BN/EN, ক্রম. Save → toast; deactivate asks confirm showing impact count.
- Faculty management inline: "নতুন ফ্যাকাল্টি" option in the select.

## C6. Courses `/admin/courses`

- Filters: search (code/name), department, program, year, "অফারিং নেই" toggle (orphan courses).
- L table: কোড (latin badge), নাম BN/EN, ক্রেডিট, বিভাগ (up to 3 chips + "+৫"), প্রশ্ন সংখ্যা, ⋯. S cards.
- **Course drawer** with tabs: তথ্য (code, names, credit) · অফারিং (list of offerings with add/edit/remove; **"সব বিভাগে যুক্ত করুন"** checkbox expands to one row per department; fields: program, year, optional semester, optional syllabus session `YYYY-YY`) · প্রশ্ন (read-only list link).
- Live duplicate code detection while typing; error shows the existing course.
- Soft delete warns if the course has questions (blocked unless reassigned).

## C7. Offerings `/admin/offerings`

- **L only:** matrix (rows = courses, columns = departments, cells = year badges per program; sticky first column and header; virtualized; filter by faculty/program/year). Click a cell → popover to add/edit/remove. Bulk: select rows + columns → "অফারিং যোগ করুন" dialog.
- **M/S:** replaced by a per-course accordion listing offerings with the same edit dialog; banner "পূর্ণ ম্যাট্রিক্স দেখতে বড় স্ক্রিন ব্যবহার করুন".

## C8. CSV import `/admin/imports`

- History table (date, type, file, rows ok/failed, status, who) + "নতুন আমদানি".
- **Wizard (3 steps):** ১ ধরন ও টেমপ্লেট (cards: বিভাগ, কোর্স অফারিং; "টেমপ্লেট ডাউনলোড") → ২ ফাইল ও যাচাই (Dropzone, encoding/header checks, **preview first 20 rows** with per-row ✓/✗ and error text; summary "৪৮০ বৈধ, ১২ ত্রুটি"; "ত্রুটির তালিকা CSV ডাউনলোড") → ৩ আমদানি (progress, result summary; valid rows import, invalid skipped). S: same wizard, preview as cards.

## C9. Users `/admin/users` (super admin)

- Filters: search (name/email), role, verified, active. L table: নাম/ইমেইল, ভূমিকা (badge), ইমেইল যাচাই ✓/✗, 2FA (admin only), শেষ লগইন, আজকের ডাউনলোড/লিমিট, ⋯ (বিস্তারিত, ব্লক/আনব্লক, ম্যানেজার করুন/শিক্ষার্থী করুন [confirm], সেশন বাতিল). **No impersonate.** Super admin row is read-only. S: cards.
- "নতুন ম্যানেজার" dialog: name, email, temp password or invite link; email sent; role assignment recorded in audit.

## C10. Managers `/admin/managers`

- **L:** master–detail. Left: manager list (search). Right: selected manager's panel with department checklist (searchable, grouped by faculty, "সব নির্বাচন"), activity summary (uploads, approvals, returns), save bar appears when dirty.
- **S:** list → tap → full-screen detail with sticky save bar.

## C11. Settings `/admin/settings`

- Grouped cards, each with its own **Save** (appears when dirty) and last-updated text: **সাধারণ** (registration open, Google login enabled), **ডাউনলোড** (question_price [৳, 0 = ফ্রি], daily limit, max upload MB, watermark text), **ইমেইল** (read-only status "কনফিগার করা আছে ✓/✗"; no secrets).
- Changing price or limits opens a confirm dialog with old → new values. Validation rules from Zod; success toast; audit logged.
- Switch on "Google login" is disabled with explanation if credentials are missing.

## C12. Audit log `/admin/audit`

- Filters: date range, actor, action, entity type. L table: সময়, ব্যবহারকারী (name + role), কাজ (badge), বস্তু (type + id link), IP (hash prefix), expand arrow → inline **before/after diff** (changed fields highlighted). S: cards with expandable diff. Server-side pagination; export is out of scope.

---

# PART D — RESPONSIVE ACCEPTANCE (per page)

For every page above verify at **320, 360, 390, 768, 1024, 1440, 1920** in light and dark:

1. No horizontal scroll (automated: UI-3 spec).
2. Primary action visible without hunting (S: in the thumb zone; L: in the header or aside).
3. Text never clipped: longest real course name (60+ Bengali characters) and longest department name tested.
4. Tables are scrollable only inside their container; sticky headers work.
5. Overlays fit: sheets ≤ 90dvh, dialogs scroll internally, nothing under the soft keyboard.
6. Tab order follows visual order; focus visible; Esc closes overlays.
7. Loading → content swap without layout shift (CLS < 0.1).
