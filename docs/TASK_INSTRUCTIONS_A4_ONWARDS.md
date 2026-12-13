# Task Instructions — A4 onwards (proshnoarchive.com)

> A3-এর নির্দেশনার একই ফরম্যাটে A4 থেকে বাকি সব টাস্কের নির্দেশনা। প্রতিটি টাস্ক আলাদা সেশনে, `main`-এ সরাসরি, owner নিজে commit করবেন — AI কখনো `git commit`/push করবে না, কোনো কমান্ড চালাবে না (lint/typecheck/build/test/dev server owner চালাবেন)।
>
> প্রতিটি টাস্ক শুরুতে পড়ুন: `docs/PROJECT.md`, `docs/CONVENTIONS.md`, `docs/DATABASE.md`, `docs/DESIGN.md`, `docs/UI_PLAN.md` §3.3 ও §6 (শুধু ব্যবহৃত কম্পোনেন্ট), সংশ্লিষ্ট `docs/UI_SCREENS.md` অংশ, এবং প্রয়োজন হলে `DATABASE.md` §6।
>
> **সাধারণ নিয়ম (সব টাস্কে প্রযোজ্য):**
>
> - Permissions সার্ভারে enforce করুন (service + API route + `route-access-policy.ts`), শুধু UI-তে নয়। প্রতিটি protected route/action-এ `requireUser()`/`requireRole(...)` + pure policy check।
> - প্রতিটি admin/manager mutation-এ `audit_logs` row (actor, action, entity, before/after) একই transaction-এ লিখুন। Soft delete only।
> - Layer flow: `src/app` → `src/server/services` → `src/server/repositories` → `src/server/db`। Route handler ও component শুধু Zod validate + service call + render। Repository শুধু parameterized Prisma query, `deleted_at IS NULL` helper দিয়ে।
> - TypeScript `strict`, `any` নয়, un-commented `!` নয়। সব external input Zod দিয়ে validate করুন (`src/server/validators/`)।
> - Error শুধু `AppError` subclass throw করুন। API shape: `{ "data": ... }` (+ list-এ `{ "meta": { page, pageSize, total } }`) বা `{ "error": { code, message, details? } }`।
> - সব UI text শুধু `src/lib/messages.ts` থেকে। Bengali-first ("আপনি" tone)। `PDF`, `Login`, course code ও code/year digits English/Latin; running text-এ Bengali digits।
> - Design tokens only (`src/styles/globals.css`, `docs/DESIGN.md`)। Hard-coded color/px নয়। Mobile-first 360px, ≥44×44px target, visible 2px focus ring, icon + label for status।
> - `cacheComponents` rules: কোনো `dynamic`/`revalidate` export নয়; request-time read `Suspense`-এর ভিতরে, `markRequestTime()` দিয়ে।
> - No new libraries without owner approval। No data-table library — plain table markup।
> - Tests আগে লিখুন (auth, permissions, downloads, uploads-এ আবশ্যক), কিন্তু চালাবেন না — owner চালাবেন।
> - শেষে দিন: files changed, what to review manually, commands owner should run।

---

## Task A4: Offerings matrix admin

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part C7 only; `DATABASE.md` §6 (importer formats) only for reference.

Permissions (decision): only `super_admin` can create/edit/delete offerings. Content managers get **no** offerings page (nav-এ দেখানো হবে না, API-তেও 403)। Enforce on the server in every service/API, not only in the UI. Every mutation writes an `audit_logs` row (actor, action, entity, before/after). Soft delete only.

Build:

1. `/admin/offerings`: **Large (≥1024) only** matrix — rows = courses, columns = departments, cells = year badges per program; sticky first column and header; filter by faculty/program/year; server-side pagination or virtualization যাতে 36 departments × শত শত course-এ page hang না করে। Click a cell → popover to add/edit/remove (A3-এর OfferingService reuse করুন, নতুন service নয়)।
2. **Medium/Small (<1024):** per-course accordion listing offerings with the same edit dialog; banner "পূর্ণ ম্যাট্রিক্স দেখতে বড় স্ক্রিন ব্যবহার করুন" (`messages.ts` থেকে)।
3. Bulk: select rows + columns → "অফারিং যোগ করুন" dialog (program, academic year 1–4, optional semester 1–2, optional syllabus session `YYYY-YY`); এক transaction-এ সব cell-এ create, existing row skip (idempotent, `uq_course_offerings` identity: course × department × program × `COALESCE(syllabus_session,'')`)।
4. Cell-এ একাধিক program/year থাকলে সব badge দেখান; duplicate identity হলে Bengali error inline দেখান।
5. Services/repositories per CONVENTIONS: বিদ্যমান `OfferingService`/`offering-repository` reuse করুন; matrix read-এর জন্য নতুন repository query যোগ করুন (parameterized, `deleted_at IS NULL`)। Zod validators `src/server/validators`-এ।
6. States: skeletons matching layout (matrix skeleton rows/columns), EmptyState (কোনো course/department না থাকলে), inline errors, toasts for success। Follow `cacheComponents` rules (no `dynamic`/`revalidate`; request-time reads inside `Suspense`)।
7. Write the tests (do not run): permission tests (student/manager/guest cannot mutate; manager cannot even read matrix API), bulk add idempotency (second run creates 0, skips existing), duplicate cell rejected, audit row written per created offering, matrix filter (faculty/program/year) returns only matching cells।
8. Replace the "শীঘ্রই আসছে" placeholder for `/admin/offerings` nav item। No new libraries (no data-table/virtualization library; plain table markup + CSS sticky)। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task A5: CSV import wizard

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part C8 only; `DATABASE.md` §6 (importer formats) — **এই টাস্কে পুরোটা পড়ুন**।

Permissions (decision): only `super_admin` can upload/import CSV। Content managers ও students-এর জন্য API 403, UI-তে nav item দেখানো হবে না। Enforce on the server in every service/API। Every import (সফল row-ও) `import_jobs` + `audit_logs`-এ record করুন। Soft delete only (import কখনো hard delete করে না)।

Build:

1. `/admin/imports`: history table (date, type, file, rows ok/failed, status, who) + "নতুন আমদানি" primary action। Server-side pagination (shared `Pagination`, real links, URL state)।
2. **Wizard (3 steps):** ১ ধরন ও টেমপ্লেট (cards: বিভাগ, কোর্স অফারিং; "টেমপ্লেট ডাউনলোড" — `DATABASE.md` §6 header অনুযায়ী CSV generate করুন) → ২ ফাইল ও যাচাই (Dropzone, encoding/header checks, **preview first 20 rows** with per-row ✓/✗ and error text; summary "৪৮০ বৈধ, ১২ ত্রুটি"; "ত্রুটির তালিকা CSV ডাউনলোড") → ৩ আমদানি (progress, result summary; valid rows import, invalid skipped)। Small: same wizard, preview as cards।
3. Import formats exactly as `DATABASE.md` §6:
   - **departments:** `faculty_slug, code, slug, name_bn, name_en, sort_order`
   - **course_offerings:** `course_code, course_name_bn, course_name_en, credit, department_slug, program_slug, academic_year, semester, syllabus_session`
   - `department_slug = ALL` expands to every **active** department (one row per department)।
   - Course created once by normalized code (`normalizeCourseCode`, `src/lib/course-code.ts` — DB generated column-এর একই regex `[\s\-_.]+`); later rows only add offerings।
   - Import idempotent: re-running same file creates no duplicates (`uq_courses_code`, `uq_course_offerings`)। Row errors `import_jobs.error_report`-এ collect করুন; valid rows still import।
4. File validation: size limit settings থেকে, UTF-8 decode check, header exact match, per-row Zod validate (`src/server/validators/`)। Client file name কখনো path-এ ব্যবহার করবেন না; CSV memory-তে parse করুন, disk-এ রাখলে UUID key-তে `StorageAdapter` দিয়ে।
5. Services/repositories per CONVENTIONS (`ImportService`, `import-repository`); multi-row import এক transaction-এ নয় — row-by-row, যাতে এক row fail হলে বাকিগুলো import হয়; কিন্তু এক row-এর course+offering এক transaction-এ। প্রতিটি সফল import-এ `import_jobs` row (status `pending → running → completed/failed`, total/ok/failed rows, `error_report`) + audit row।
6. States: skeletons matching layout, EmptyState (history খালি হলে), inline errors (per-row), toasts for success, wizard step-এ progress indicator। Follow `cacheComponents` rules।
7. Write the tests (do not run): permission tests (student/manager/guest cannot import), department CSV idempotency (second run updates, no duplicate), course_offerings `ALL` expansion + idempotency, invalid header rejected, per-row error collection (valid rows still import), audit + `import_jobs` row written।
8. Replace the "শীঘ্রই আসছে" placeholder for `/admin/imports` nav item। No new libraries (CSV parser বিদ্যমান `src/lib/csv.ts` reuse করুন)। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task A6: Question upload stepper

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part C3 only; `DATABASE.md` §6 only for reference।

> **নোট:** A6-এর stepper, `QuestionUploadService`, file validation ও API ইতিমধ্যে তৈরি আছে (`src/components/admin/upload-stepper.tsx`, `src/server/services/question-upload-service.ts`, `src/server/validators/file-validation.ts`, `/api/v1/admin/questions/*`)। এই টাস্কে নতুন করে বানাবেন না — spec-এর সাথে gap-check করে শুধু missing/buggy অংশ ঠিক করুন, এবং tests সম্পূর্ণ করুন।

Permissions (decision): `content_manager` ও `super_admin` upload করতে পারবে। Manager শুধু তাঁর assigned departments-এর course-এর জন্য draft তৈরি/সম্পাদনা/জমা দিতে পারবে; অন্যের draft সম্পাদনা করতে পারবে না। শুধু `super_admin` সরাসরি publish করতে পারবে। Enforce on the server in every service/API (`canManageQuestion` policy + manager scope check), not only in the UI. Every mutation writes an `audit_logs` row। Soft delete only; published question-এর PDF কখনো delete নয় — replace in place এক transaction-এ।

Build:

1. `/admin/questions/new`: focus mode (bottom nav hidden, `?focus=1`)। Stepper 1-based, `aria-current="step"`।
   - **Large:** vertical `Stepper` rail (240) · form (max 640) · sticky "সারাংশ" card (320)।
   - **Medium:** horizontal stepper on top, form full width, summary collapses under form।
   - **Small:** compact stepper (circles + current step title), form, **sticky bottom action bar** (পিছনে / পরের ধাপ), summary visible only in step 4।
2. **Step 1 কোর্স:** course combobox (type code or name, code badge + dept chips); "নতুন কোর্স তৈরি করুন" drawer/sheet (code with live normalization preview "ECO 101 → ECO101" via `normalizeCourseCode`, names, credit; duplicate warning links to existing course)। Manager sees only courses of assigned departments (server-side scope, শুধু UI filter নয়)।
3. **Step 2 পরীক্ষা:** exam year (select, newest first), session (auto-suggested from year, editable `YYYY-YY`), kind radio-cards (নিয়মিত / ইমপ্রুভমেন্ট / বিশেষ), "অ্যাডভান্সড" collapsible with variant। **Live duplicate check:** same course+exam+variant থাকলে warning card with link, "পরের ধাপ" disabled।
4. **Step 3 ফাইল:** PDF Dropzone (required) + optional Word/Markdown rows। প্রতিটি `FileRow`-এ live checklist: ফাইলের ধরন ✓ · সাইজ ✓ · পড়া যায় ✓ · ডুপ্লিকেট নয় ✓ (same-hash warning, not blocking, shows where)। Upload progress bar, cancel, replace। Errors specific ("এই PDF পাসওয়ার্ড দেওয়া")। Validation: size (settings `max_upload_mb`), magic bytes (`%PDF-`, ZIP+docx structure, UTF-8 text), `pdf-lib` check (valid, unencrypted)। Storage শুধু `StorageAdapter` দিয়ে, UUID key (`YYYY/<uuid>.pdf`), client file name path-এ নয়।
5. **Step 4 জমা:** summary + checklist; manager: "রিভিউয়ের জন্য জমা দিন"; super admin: "সরাসরি পাবলিশ করুন" বা "ড্রাফট রাখুন"। Draft step 1-এর পর তৈরি ও autosave; leaving shows "ড্রাফট সংরক্ষিত" and resumes later। Success screen: "আরেকটি আপলোড করুন" (course/exam prefilled option) + "তালিকায় যান"।
6. Services/repositories per CONVENTIONS: বিদ্যমান `QuestionUploadService`/`question-repository` reuse করুন; Zod validators `src/server/validators/question.ts`। Publish-এ DB trigger (`trg_questions_require_pdf`) সম্মান করুন — active PDF ছাড়া publish নয়।
7. States: skeletons matching layout, EmptyState, inline errors, toasts for success, button pending states। Follow `cacheComponents` rules।
8. Write/complete the tests (do not run): permission tests (student/guest cannot upload; manager cannot touch other department course বা অন্যের draft; manager cannot publish), duplicate identity blocked + live check, file validation (wrong magic bytes, oversized, encrypted/corrupt PDF rejected, duplicate hash warned not blocked), PDF required before submit, audit row written, manager scope in course search।
9. Replace the "শীঘ্রই আসছে" placeholder for `/admin/questions/new` nav item (যদি থাকে)। No new libraries। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task A7: Review queue + review screen

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part C4 only; `DATABASE.md` §6 only for reference।

Permissions (decision): only `super_admin` can view review queue/screen এবং approve/reject করতে পারবে। Content managers ও students-এর জন্য page ও API দুটোতেই 403। Enforce on the server in every service/API, not only in the UI. Every review action writes an `audit_logs` row (actor, action, entity, before/after)। Soft delete only।

Build:

1. `/admin/review` queue: oldest first (`ix_questions_status_created`)। **Large:** table (course, exam, uploader + dept, submitted time ago, wait-time badge turning warning after 3 days, actions)। **Small:** cards। Keyboard: Enter opens। Server-side pagination (shared `Pagination`, real links, URL state)।
2. `/admin/review/[id]` screen:
   - **Large:** split view। Left 60%: `PdfViewer` (admin-only preview route — no watermark, no download count, `Cache-Control: private, no-store`; toolbar: নতুন ট্যাবে খুলুন, আসল ফাইল ডাউনলোড [logged])। Right 40% (scrolls): metadata card, **review checklist** (কোর্স ও সাল মিলছে · পড়া যায় · সম্পূর্ণ · ডুপ্লিকেট নয়; checking all is not mandatory but is recorded), other formats, uploader note, history। Sticky bottom of right panel: **অনুমোদন (A)** primary · **ফেরত দিন (R)** destructive-outline → dialog requiring reason (10–500 chars) with quick-reason chips ("ফাইল অস্পষ্ট", "ভুল কোর্স/সাল", "অসম্পূর্ণ")।
   - **Medium:** stacked: viewer (60vh) then panel।
   - **Small:** tabs [ফাইল | তথ্য]; actions in sticky bottom bar; "নতুন ট্যাবে খুলুন" prominent (inline PDF phones-এ unreliable)।
3. Keyboard: `J/K` prev/next in queue; after action auto-advances to next item with toast + undo (5 s for approve only if not yet published; otherwise unpublish)। Shortcuts শুধু Large-এ, কখনো required নয়; "?" help popover-এ list করুন।
4. Status flow enforce করুন: `draft → in_review → published`; reviewer may `rejected` (with note); published may become `unpublished`। শুধু `super_admin` `published`/`rejected`/`unpublished` set করতে পারবে। Publish gate: active PDF ছাড়া publish নয় (DB trigger `trg_questions_require_pdf` + service check)। Published question-এর PDF replace in place (same `question_files` row update, এক transaction-এ), কখনো delete নয়।
5. Services/repositories per CONVENTIONS (`ReviewService` বা বিদ্যমান question service-এ review action যোগ করুন — owner-এর সাথে structure নিয়ে সন্দেহ থাকলে জিজ্ঞেস করুন, নতুন folder বানাবেন না)। Zod validators `src/server/validators/`-এ (reject reason 10–500 chars)। Preview route শুধু `StorageAdapter.getStream` দিয়ে, কখনো public path নয়, কখনো client-এ storage key/path leak নয়।
6. States: skeletons matching layout (queue rows + viewer/panel), EmptyState (queue খালি হলে), inline errors, toasts for success/undo। Follow `cacheComponents` rules (no `dynamic`/`revalidate`; request-time reads inside `Suspense`)। Publish-এর পর `revalidateTag("questions")` / affected tags (`course:<id>`) call করুন।
7. Write the tests (do not run): permission tests (student/manager/guest cannot view queue বা review action করতে পারবে না), approve requires active PDF, reject requires reason 10–500 chars, only super_admin sets published/rejected/unpublished, audit row written (before/after status), preview route requires admin session + `no-store` header, published PDF cannot be soft-deleted (replace-in-place path)।
8. Replace the "শীঘ্রই আসছে" placeholder for `/admin/review` nav item। No new libraries (PDF preview-এর জন্য কোনো viewer library নয় — admin preview route + iframe + "open in new tab" fallback)। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task A8: Users, Managers, Settings, Audit

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part C9, C10, C11, C12 only; `DATABASE.md` §6 only for reference।

Permissions (decision): only `super_admin` — users, managers, settings, audit সবকিছু। Content managers ও students-এর জন্য page ও API দুটোতেই 403 (settings-এর 2FA card ছাড়া, যা ইতিমধ্যে আছে)। Enforce on the server in every service/API, not only in the UI. Every mutation writes an `audit_logs` row (actor, action, entity, before/after)। Soft delete only; `audit_logs` append-only (কখনো update/delete নয়)। **Impersonate নেই — কখনো যোগ করবেন না।**

Build:

1. **`/admin/users` (C9):** filters (search name/email, role, verified, active — URL state)। **Large** table: নাম/ইমেইল, ভূমিকা (badge), ইমেইল যাচাই ✓/✗, 2FA (admin only), শেষ লগইন, আজকের ডাউনলোড/লিমিট, ⋯ (বিস্তারিত, ব্লক/আনব্লক, ম্যানেজার করুন/শিক্ষার্থী করুন [confirm], সেশন বাতিল)। Super admin row read-only। **Small:** cards। Server-side pagination (shared `Pagination`, real links)।
2. **"নতুন ম্যানেজার" dialog:** name, email, temp password or invite link; email sent; role assignment recorded in audit। Public sign-up সবসময় `student` — manager শুধু super admin তৈরি করতে পারবে। Exactly one `super_admin` enforce করুন (service check + DB partial unique index সম্মান)।
3. **`/admin/managers` (C10):** **Large** master–detail: left manager list (search), right selected manager's panel with department checklist (searchable, grouped by faculty, "সব নির্বাচন"), activity summary (uploads, approvals, returns), save bar appears when dirty। **Small:** list → tap → full-screen detail with sticky save bar। `manager_departments`-এ শুধু `content_manager` role-এর user-ই assign করা যাবে (DB trigger `ensure_manager_role` + service check)।
4. **`/admin/settings` (C11):** grouped cards, each with its own **Save** (appears when dirty) and last-updated text: **সাধারণ** (registration open, Google login enabled), **ডাউনলোড** (`question_price` [৳, 0 = ফ্রি], daily limit, max upload MB, watermark text), **ইমেইল** (read-only status "কনফিগার করা আছে ✓/✗"; **no secrets — email API key কখনো form-এ নয়**, secrets শুধু `.env`-এ)। Price/limit বদলালে confirm dialog with old → new values। Validation Zod থেকে; success toast; audit logged। "Google login" switch credentials না থাকলে disabled with explanation। Settings read করুন settings service দিয়ে (short cache); লেখার পর cache invalidate করুন। বিদ্যমান 2FA card (`/admin/settings`-এ ইতিমধ্যে আছে) অক্ষত রাখুন।
5. **`/admin/audit` (C12):** filters (date range, actor, action, entity type — URL state)। **Large** table: সময়, ব্যবহারকারী (name + role), কাজ (badge), বস্তু (type + id link), IP (hash prefix — raw IP কখনো নয়), expand arrow → inline **before/after diff** (changed fields highlighted)। **Small:** cards with expandable diff। Server-side pagination; export out of scope।
6. Services/repositories per CONVENTIONS (`UserAdminService`, `ManagerService`, `SettingsService`, `AuditService` — বিদ্যমান `settings-service.ts` reuse/extend করুন)। Zod validators `src/server/validators/`-এ। User block/unblock-এ `is_active` toggle + সব session revoke (block-এ); role change-এ পুরনো role-এর সাথে সম্পর্কিত access সাথে সাথে কার্যকর হবে (session থেকে role পড়া হয় — client role কখনো trust নয়)।
7. States: skeletons matching layout, EmptyState, inline errors, toasts for success, dirty-state save bars। Follow `cacheComponents` rules।
8. Write the tests (do not run): permission tests (student/manager/guest cannot access users/managers/settings/audit page বা API), manager create (only super_admin, audit written), manager department assignment (non-manager user rejected), exactly-one-super-admin enforced, settings change audit + confirm values, audit list filters + before/after diff data, block user revokes sessions, no impersonate endpoint exists (route-access policy-তে নেই)।
9. Replace the "শীঘ্রই আসছে" placeholders for these nav items (users, managers, audit; settings-এর placeholder থাকলে সেটাও)। No new libraries। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task B1: Public shell + Home

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part A0 and A1 only; `DATABASE.md` §6 only for reference।

Permissions (decision): public pages সবার জন্য (guest browse/search করতে পারবে); download-এর জন্য login লাগবে (B3)। কোনো protected data public page-এ leak করবেন না — শুধু published, non-deleted data (`v_public_questions` / published-only repository query)।

Build:

1. **Public shell (A0):** `SiteHeader` (sticky, 64px Large / 56px Small, `bg-bg/85` + backdrop blur, bottom border after scroll) + `SiteFooter` + `<main>`। Large: logo ("প্রশ্ন আর্কাইভ" + paper icon) · `SearchField header` (max 480, `/` hint) · links (বিভাগ, সাম্প্রতিক) · theme toggle · `লগইন` (secondary) + `সাইন-আপ` (primary) or Avatar menu। Medium: logo · inline search · theme · login/avatar। Small: logo · search icon (full-screen overlay) · theme · menu icon → right sheet। Unverified-email user-এর জন্য header-এর নিচে slim `Alert` banner: "ইমেইল যাচাই করুন, নইলে ডাউনলোড করা যাবে না" + "আবার পাঠান"।
2. **Footer:** Large: brand block (one-line description) + columns (ব্রাউজ: বিভাগ/সাম্প্রতিক; সাহায্য: about/contact; আইনি: privacy/terms) + bottom line "© ২০২৬ প্রশ্ন আর্কাইভ. জাতীয় বিশ্ববিদ্যালয়ের সাথে সম্পর্কিত নয়"। Small: stacked, links in 2 columns।
3. **Home `/` (A1):** Large reference layout — Hero (gradient top: primary-soft → bg) with Display H1 "কোন প্রশ্ন খুঁজছেন?", sub, `SearchField hero` (56px) + hint "যেমন: ECO 101", popular chips (real data থেকে, fabricated নয়), decorative "stacked papers" SVG (aria-hidden) · Program shortcuts: 4 cards (অনার্স | ডিগ্রি | মাস্টার্স প্রিলি | ফাইনাল) · আপনার বিভাগ / সব বিভাগ: filter box + `DepartmentTile` grid (4 cols) · সাম্প্রতিক প্রশ্ন: `QuestionCard` grid (3 cols) + "সব দেখুন →" · কীভাবে কাজ করে: 3 steps (খুঁজুন → লগইন করুন → ডাউনলোড করুন) · Footer। Medium/Small-এর responsive rules `UI_SCREENS.md` A1 অনুযায়ী।
4. **SearchField behavior** (`UI_PLAN.md` §6.1 exactly): debounce 200ms, query ≥1 char, cancel in-flight, inline spinner after 300ms; normalize before searching (trim, collapse spaces, Bengali digits → Latin, strip `-_.` in code-like tokens); dropdown groups (max 3 each): কোর্স, বিভাগ, প্রশ্ন; empty query-এ recent searches (localStorage max 5) + popular departments; no results-এ friendly message + suggestion chips; keyboard `/`, ↑/↓, Enter, Esc; ARIA combobox pattern (`aria-activedescendant`)। Small-এ header search icon → full-screen overlay with autofocus।
5. Logged-in with profile department: first block "আপনার বিভাগ: <tile> + ১ম–৪র্থ বর্ষ quick links"। Stat strip (published questions, departments, courses) শুধু counts real এবং settings threshold exceed করলে।
6. SEO/rendering: public data `"use cache"` + `cacheLife("hours")` + `cacheTag("questions")` ইত্যাদি; **কোনো `dynamic`/`revalidate` export নয়** (`cacheComponents`)। `generateMetadata`, canonical URL, JSON-LD (`JSON.stringify` দিয়ে trusted fields থেকে)। Images `next/image` with width/height, lazy below fold; hero-তে কোনো image নেই (LCP = heading text)।
7. States: tiles/cards skeletons (same dimensions, no layout shift), zero published questions → "recent" hide করে EmptyState "শীঘ্রই প্রশ্ন যুক্ত হচ্ছে" (শুধু launch content না থাকলে), error state per segment (`error.tsx`)। Follow `cacheComponents` rules।
8. Write the tests (do not run): unit — `normalizeQuery` (Bengali digits, code normalization), `formatNumberBn`/`formatYearBn`; E2E (Playwright, mobile viewport) — home renders at 360px both themes, no horizontal overflow, search overlay opens, popular chip navigates। Lighthouse mobile ≥90 target note করুন (owner চালাবেন)।
9. No new libraries beyond `UI_PLAN.md` §10-এ listed **[owner approval]** items (`next-themes`, `sonner`, shadcn primitives — ইতিমধ্যে থাকলে reuse)। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task B2: Department, program-year, course pages

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part A3, A4, A5 only; `DATABASE.md` §6 only for reference।

Permissions (decision): public, guest-accessible; শুধু published, non-deleted questions/courses/departments দেখানো হবে। Unpublished/soft-deleted কখনো public page-এ নয় (repository-তে `status = 'published'` + `deleted_at IS NULL` filter, service-এ enforce)।

Build:

1. **Department `/department/[slug]` (A3):** header block (large monogram tile 64px — faculty tint `var(--tint-n-*)`, `faculty.sort_order % 6`, no faculty → #6; BN name H1, EN name muted, faculty badge, counts কোর্স/প্রশ্ন) · **Program tabs** (অনার্স | ডিগ্রি | মাস্টার্স …; only programs that have offerings, URL-synced `?program=`) · **Year grid** (selected program-এর জন্য: "১ম বর্ষ", "২য় বর্ষ"… cards with course count + question count, link to program-year page; Large 4 cols, Medium 2 cols, Small 1 col) · "জনপ্রিয় কোর্স": top 6 by downloads compact rows। Empty program: "এই প্রোগ্রামে এখনো কোর্স যুক্ত হয়নি"।
2. **Program-year `/department/[slug]/[program]/[year]` (A4):** Breadcrumb + context header "অর্থনীতি › অনার্স › ১ম বর্ষ" · controls row: in-page search ("কোর্স খুঁজুন"), semester chips (সব / ১ম / ২য়) if semesters exist, sort (কোড / বেশি প্রশ্ন) — state URL-এ · **CourseCard grid** (Large 3 cols, Medium 2 cols, Small 1 col): course name BN (2 lines), EN name muted, code badge (Latin, tabular), credit badge, "১২টি প্রশ্ন" with latest year, chevron · Pagination when > 24 courses (shared `Pagination`, real links)।
3. **Course `/course/[code]` (A5):** Breadcrumb · course header (name BN/EN, code, credit; "যেসব বিভাগে আছে": department chips links) · main (8 cols): year selector pills সব|২০২৪|২০২৩… (URL `?year=`, "সব" হলে grouped by year with sticky year headings) + question rows · aside (4 cols, sticky): course info card + "একই বর্ষের অন্য কোর্স"। **Question row:** year (large), session, kind badge (regular/improvement/special), variant, FormatChips, size, compact DownloadButton (B3 পর্যন্ত placeholder state — guest label "লগইন করে ডাউনলোড করুন" link to `/login?next=...`)। Whole row links to question page; download button separate target (stretched-link pattern)। Medium: aside below list। Small: aside accordion "কোর্সের তথ্য"। Empty: "এই কোর্সের প্রশ্ন এখনো যুক্ত হয়নি"।
4. Ordinals: `formatYearBn(n)` দিয়ে ১ম, ২য়, ৩য়, ৪র্থ বর্ষ — কখনো `{year}তম বছর` নয়। Digits: Bengali in running text (`formatNumberBn`), Latin in codes/years badges/inputs।
5. SEO/rendering: `generateMetadata` (title/description/canonical), JSON-LD (LearningResource + Breadcrumb, `JSON.stringify` trusted fields থেকে), `"use cache"` + `cacheLife` + `cacheTag("course:<id>")` ইত্যাদি; **no `dynamic`/`revalidate`**। 404 হলে friendly not-found with search box + popular departments।
6. Services/repositories per CONVENTIONS (`PublicDepartmentService`, `PublicCourseService` বা বিদ্যমান public service extend করুন); public reads শুধু published data-তে সীমাবদ্ধ রাখুন repository query-তে। Search/filter state URL-এ (shareable, crawlable)।
7. States: skeletons matching layout (tiles, cards, rows), EmptyState per page, error state per segment। Follow `cacheComponents` rules (request-time reads inside `Suspense` যেখানে session/user-specific কিছু লাগে — যেমন DownloadButton-এর guest/logged-in state)।
8. Write the tests (do not run): unit — `formatYearBn` ordinals, course slug from normalized code; integration — unpublished/soft-deleted question public list-এ আসে না, department counts শুধু published; E2E — department → program-year → course navigation at 360px, no horizontal overflow, tabs URL-synced।
9. No new libraries। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task B3: Question page + DownloadButton + related

Read: `UI_PLAN.md` §3.3, §6 and §6.2 (only components you use); `UI_SCREENS.md` Part A6 only; `DATABASE.md` §6 only for reference।

Permissions (decision): question page public (published only); **download শুধু logged-in, email-verified, active student-এর জন্য** — guest/manager/admin-ও `canDownload()` policy ছাড়া download করতে পারবে না (admin preview আলাদা route, A7)। Enforce on the server in every service/API, not only in the UI. Every download writes a `downloads` row with `price_at_download`।

Build:

1. **Question `/question/[slug]` (A6):** Breadcrumb · Large: main (8 cols) — H1: course name + "২০২২ প্রশ্ন", badges (code · session · kind), info list (প্রোগ্রাম, বর্ষ, বিভাগ…), preview area (soft placeholder with icon — page-1 image Phase 6, এখন নয়), Related: অন্য সালের প্রশ্ন (chips), Related: একই বর্ষের অন্য কোর্স (cards) · aside (4 cols, sticky) DownloadCard: [PDF ডাউনলোড (২.১ MB)] primary, Word/Markdown links (যদি থাকে), Meter "আজ ১২/৫০", watermark note। Medium: DownloadCard inline below header। Small: content stacked; **sticky bottom bar** primary DownloadButton (+ "অন্যান্য ফরম্যাট" sheet for Word/MD), safe-area padding, soft keyboard open হলে hide।
2. **DownloadButton — all states exactly** (`DESIGN.md` §6 + `UI_PLAN.md` §6.2): Guest → "লগইন করে ডাউনলোড করুন" → `/login?next=<current path>` (login-এর পর exact page-এ return, button focused, one-time hint "এখন ডাউনলোড করতে পারবেন") · Email unverified → "ডাউনলোডের আগে ইমেইল যাচাই করুন" + resend offer · Ready → "PDF ডাউনলোড (2.1 MB)" · In progress → width locked, indeterminate progress bar inside, label "ফাইল তৈরি হচ্ছে…", 60s timeout → error state · Done → label "আবার ডাউনলোড", toast "ডাউনলোড শুরু হয়েছে", daily meter optimistic update · Daily limit → "আজকের সীমা শেষ। কাল আবার চেষ্টা করুন" + reset time · Error → "ডাউনলোড করা যায়নি। আবার চেষ্টা করুন" + Retry · Paid (future) → "৳XX দিয়ে ডাউনলোড করুন" (v1-এ price 0, state code-এ রাখুন কিন্তু UI-তে দেখাবেন না যতক্ষণ price > 0 নয়)।
3. **Delivery mechanism** (`UI_PLAN.md` §6.2 recommended, `CONVENTIONS.md`-এ document করুন): POST returns a **single-use, 30-second URL**; browser navigates to it; server authenticates → `canDownload()` → watermark (PDF) → stream with `Cache-Control: private, no-store` + `Content-Disposition: attachment` → insert `downloads` row (`price_at_download` from settings at that moment)। Avoid blob-download (iOS Safari quirks)।
4. **Watermark:** PDF-এ site name + `users.public_id` per request (`pdf-lib`)। **Watermark failure = no download** — কখনো raw file fallback নয়; error দেখান এবং log করুন (no secrets/paths in log)। Concurrent watermark jobs limit করুন (config `WATERMARK_CONCURRENCY`, default 4)। DOCX/MD served as-is (শুধু `canDownload()` gate-এর পর)।
5. **`canDownload(user, questionFile)` policy** (`src/server/policies/`, pure function, unit-tested): active account, verified email, question published, daily limit not exceeded, (future) payment। Daily limit settings (`daily_download_limit`) থেকে; limit exceed হলে Bengali message + reset time। Rate-limit download endpoint-এও।
6. Files শুধু `StorageAdapter.getStream` দিয়ে access করুন — কখনো direct `fs` নয়, কখনো public path নয়, storage key client-এ leak নয়। Unpublished/missing question → friendly 404 with course link।
7. SEO: H1 contains course name + year; JSON-LD LearningResource + Breadcrumb; canonical; `generateMetadata`। Public data `"use cache"` + tags; **no `dynamic`/`revalidate`**।
8. States: skeleton matching layout (header, info list, DownloadCard), error/limit states above, offline notice reuse করুন। Follow `cacheComponents` rules (user/session-specific DownloadButton state request-time, `Suspense`-এর ভিতরে)।
9. Write the tests (do not run): unit — `canDownload` matrix (guest, unverified, inactive, unpublished, limit exceeded, ready), watermark function (adds text, failure throws); integration — download writes `downloads` row with `price_at_download`, watermark failure → no file served, daily limit enforced, guest → 401/redirect, single-use URL expires after 30s / second use rejected; E2E — guest sees login CTA, logged-in verified user downloads (mock/stub watermark in test env)।
10. No new libraries (`pdf-lib` ইতিমধ্যে আছে)। Text only from `messages.ts`; tokens only। Delivery mechanism decision `CONVENTIONS.md`-এ লিখুন।

End with: files changed, what I must review manually, commands I should run.

---

## Task B4: Search (overlay, results page, suggestions API)

Read: `UI_PLAN.md` §3.3, §6 and §6.1 (only components you use); `UI_SCREENS.md` Part A2 only; `DATABASE.md` §6 only for reference।

Permissions (decision): search public (guest-ও করতে পারবে); শুধু published, non-deleted questions/courses/departments result-এ আসবে। কোনো unpublished/soft-deleted data leak নয়।

Build:

1. **SearchField** (`UI_PLAN.md` §6.1 exactly — B1-এ তৈরি থাকলে reuse করুন, নতুন করে বানাবেন না): variants `hero` (56px), `header` (40px), `overlay` (full-screen Small)। Debounce 200ms; query ≥1 char; cancel in-flight; inline spinner after 300ms। Normalize before searching: trim, collapse spaces, Bengali digits → Latin, strip `-_.` in code-like tokens (`eco-101`, `ECO101` → match `ECO 101`) — `normalizeQuery` (`src/lib/format.ts`) unit-tested হতে হবে। Dropdown groups (max 3 each): **কোর্স**, **বিভাগ**, **প্রশ্ন**; row-তে highlighted match, code badge, context (department/year)। Empty query on focus: recent searches (localStorage, max 5, per-item remove, "সব মুছুন") + popular departments। No results: friendly message + suggestion chips (popular codes) + "বিভাগ ব্রাউজ করুন"। Keyboard: `/` focuses (when not typing), ↑/↓ move, Enter opens highlighted or goes to `/search?q=`, Esc closes/clears, Tab leaves। ARIA combobox pattern with `aria-activedescendant`। Small: header search icon → full-screen overlay with autofocus, results below, cancel button।
2. **Suggestions API** (`/api/v1/search/suggestions` বা CONVENTIONS অনুযায়ী versioned route): Zod validate query (max length, min 1 char), শুধু published data, limit per group (3), response shape `{ data: { courses, departments, questions } }`। PostgreSQL full text (`simple` config, `search_vector`) + `pg_trgm` indexes ব্যবহার করুন (`ix_courses_search`, `ix_courses_code_trgm` ইত্যাদি); প্রতি query-তে `EXPLAIN`-friendly query লিখুন, N+1 নয়।
3. **Results page `/search?q=&dept=&program=&year=&exam=&page=` (A2):** Large: left filter sidebar (280px: বিভাগ combobox, প্রোগ্রাম radio, বর্ষ chips, পরীক্ষার সাল range/select, ফরম্যাট checkboxes) + results column (count + sort select: প্রাসঙ্গিকতা / নতুন / বেশি ডাউনলোড) + `QuestionCard` list। Medium: filters "ফিল্টার" popover-এর পেছনে; results 2-col grid। Small: sticky bar with search field + "ফিল্টার (২)" button → bottom sheet (apply/clear); active filters removable chips row; results 1 col; pagination compact numbered links + "আরও দেখুন"। Query course-এর সাথে exact match হলে top-এ "কোর্স" card with link to course page, তারপর questions। Empty: message + suggestion chips + department browse। URL holds all state; `q` থাকলে page `noindex`।
4. Sort: প্রাসঙ্গিকতা (FTS rank + trigram similarity), নতুন (`published_at desc`), বেশি ডাউনলোড (`download_count desc`) — সব server-side, URL param দিয়ে।
5. SEO/rendering: results page `noindex` when `q` present; canonical `/search` (params ছাড়া) যেখানে applicable। `"use cache"` শুধু public suggestion data-এর জন্য যেখানে safe; user-specific কিছু নয়। **No `dynamic`/`revalidate`**।
6. Services/repositories per CONVENTIONS (`SearchService`, `search-repository`); সব input Zod দিয়ে validate (query, filters, page, sort enum)। Pagination shared `Pagination` component দিয়ে real links।
7. States: skeletons matching layout (sidebar + cards), EmptyState, inline error (network → "ইন্টারনেট সংযোগ দেখুন, তারপর আবার চেষ্টা করুন" + retry), loading spinner rules §6.1 অনুযায়ী। Follow `cacheComponents` rules।
8. Write the tests (do not run): unit — `normalizeQuery` (Bengali digits → Latin, code tokens, whitespace collapse); integration — suggestions শুধু published data দেয়, exact code match course group-এ আসে, filters (dept/program/year/exam/format) সঠিকভাবে কাজ করে, sort orders সঠিক, unpublished/soft-deleted leak হয় না; E2E — `/` focus search, keyboard navigation, overlay on mobile, results page filters URL state-এ থাকে।
9. No new libraries (search engine library নয় — PostgreSQL FTS + trgm v1-এ; Meilisearch/Typesense Phase 6+)। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task B5: Auth pages redesign + Account area

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part B1 and B2 only; `DATABASE.md` §6 only for reference।

> **নোট:** Auth flows, account area ও API ইতিমধ্যে তৈরি আছে (`src/app/(auth)/`, `src/app/account/`, `src/server/services/auth-service.ts`, `account-service.ts`)। এই টাস্কে redesign spec-এর সাথে gap-check করে শুধু missing/buggy অংশ ঠিক করুন — auth logic নতুন করে লিখবেন না।

Permissions (decision): auth pages public; account area শুধু logged-in user-এর (নিজের data-ই দেখতে/বদলাতে পারবে — অন্যের profile/session কখনো নয়, server-side `userId` session থেকে)। Enforce on the server in every service/API (`requireUser()`), not only in the UI।

Build:

1. **Auth layout (B1):** Large split screen — Left (45%): brand panel with primary gradient, logo, headline "আপনার পরীক্ষার প্রশ্ন, এক জায়গায়", 3 benefits with check icons (free, all departments, mobile friendly), decorative SVG। Right: form card (max 420) vertically centered, "← হোমে ফিরুন" link top-left। Medium: centered card (max 440) on `surface` background, small brand header। Small: no card border, full-width form on `bg`, logo top, primary button full width at bottom of form (not fixed)।
2. **Common form behavior:** labels above; inline validation on blur, then on change; submit button pending state; server errors `Alert` at top of form (`role="alert"`) + field errors under fields; first invalid field focused; correct `autocomplete`; password show/hide toggle; caps-lock warning। Forms: React Hook Form + shared Zod schema (`src/server/validators/` থেকে, client ও server একই schema)।
3. **Signup:** name, email, mobile (hint "যাচাই করা হয় না"), password (+ strength meter, 8+ chars), terms microcopy, Google button (only if `google_login_enabled`) with "অথবা" divider। Optional profile fields এখানে নয়। Success → "ইমেইল পাঠানো হয়েছে" screen with resend (60s countdown) and "ইমেইল বদলান"।
4. **Login:** email, password, "পাসওয়ার্ড ভুলে গেছেন?", Google button, signup link; `next` preserve করুন (login-এর পর exact page-এ return)। Unknown email ও wrong password-এ একই error ("ইমেইল বা পাসওয়ার্ড মেলেনি") — account existence leak নয়।
5. **Forgot password:** email → account থাকুক বা না থাকুক একই success message। **Reset password:** new password + confirm; token problems-এ "লিংকের মেয়াদ শেষ" with request-new action। **Verify email:** verifying (spinner) → success (check, auto-redirect in 3s to `next` or account, plus button) → expired/invalid (resend form)।
6. **Admin login** (`/admin/login`): same layout, lock badge; second step TOTP: 6 input boxes with auto-advance, paste support, "রিকভারি কোড ব্যবহার করুন" link, rate-limit message with countdown। Super admin 2FA mandatory (`ADMIN_2FA_REQUIRED` policy সম্মান করুন)।
7. **Account `/account` (B2, noindex):** Large: page header (avatar, name, email + verified badge) · left vertical tabs (প্রোফাইল, ডাউনলোড ইতিহাস, নিরাপত্তা, পছন্দ) · content card। Medium/Small: tabs horizontal scrollable segmented control above content, full-width cards। **প্রোফাইল:** name, mobile (badge "অযাচাইকৃত"), department combobox, year select, college name; Save disabled until dirty; success toast। **ডাউনলোড ইতিহাস:** list (date, question, format, re-download button), pagination, empty state; `Meter` for today's limit। **নিরাপত্তা:** change password, active sessions list with "এই ডিভাইস" label and revoke buttons, "সব জায়গা থেকে লগআউট"; super admin: 2FA status, regenerate recovery codes (confirm dialog)। **পছন্দ:** theme (লাইট/ডার্ক/সিস্টেম)। Unverified banner with resend at top (সব account page-এ)।
8. Security rules অক্ষত রাখুন: Argon2id passwords (min 8), SHA-256 hashed session/auth tokens, `HttpOnly; Secure; SameSite=Lax; Path=/` cookie, rate-limit (login, signup, password reset, email resend), password reset-এ সব session revoke। কোনো secret/token/raw email/phone stack trace client code, API error বা log-এ নয়।
9. States: skeletons matching layout, EmptyState (download history খালি হলে), inline errors, toasts। Follow `cacheComponents` rules (session/user reads request-time inside `Suspense`; **no `dynamic`/`revalidate`**)।
10. Write/complete the tests (do not run): permission tests (guest account page-এ যেতে পারে না → login redirect with `next`; user অন্যের session revoke করতে পারে না), auth flows (signup → verify → login, reset revokes all sessions, expired/reused token rejected), form validation (blur-then-change, first invalid focused), E2E mobile — signup → verify → login → account tabs।
11. No new libraries। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Task B6: Static pages, 404/500/offline, footer, SEO metadata and JSON-LD

Read: `UI_PLAN.md` §3.3 and §6 (only components you use); `UI_SCREENS.md` Part A8 and A9 only; `DATABASE.md` §6 only for reference।

Permissions (decision): সব static/system page public; কোনো protected data নয়। Contact form-এর POST rate-limited ও Zod validated হবে।

Build:

1. **Static pages `/about`, `/privacy`, `/terms`, `/contact` (A8):** 720px prose layout, H1, readable typography (body ≥16px, line-height 1.7), last-updated date (`messages.ts` থেকে)। **Contact:** simple form (name, email, message, optional question link) with rate limit and success state; field-level Bengali errors; submit pending state; success-এ একই message (account existence leak নয় — contact-এ প্রযোজ্য নয়, তবু generic success রাখুন)।
2. **404 (A9):** big code-like "৪০৪", message, `SearchField`, links to home and popular departments (real data থেকে; data না থাকলে links hide করুন, fabricated নয়)।
3. **500/error:** friendly message, retry button, support link; **no technical details** (stack trace, SQL, file path কখনো নয়)। Per-segment `error.tsx` + root `global-error.tsx` ঠিক আছে কিনা যাচাই করুন।
4. **Offline (PWA):** "ইন্টারনেট নেই" with retry; previously visited pages remain if cached। Global offline notice (`OfflineBanner`) সব page-এ ঠিকমতো কাজ করে কিনা যাচাই করুন।
5. **Maintenance banner:** top `Alert` controlled by setting (`maintenance_message`, settings service থেকে) — setting খালি হলে banner দেখাবেন না।
6. **Footer** (B1-এ তৈরি থাকলে যাচাই করুন, না থাকলে যোগ করুন): Large: brand block (one-line description) + columns (ব্রাউজ: বিভাগ/সাম্প্রতিক; সাহায্য: about/contact; আইনি: privacy/terms) + bottom line "© ২০২৬ প্রশ্ন আর্কাইভ. জাতীয় বিশ্ববিদ্যালয়ের সাথে সম্পর্কিত নয়" (disclaimer text owner-confirmed)। Small: stacked, links in 2 columns।
7. **SEO metadata ও JSON-LD (সব public page-এ):** `generateMetadata` per route (title, description, canonical URL, Open Graph), JSON-LD (`JSON.stringify` trusted fields থেকে — কখনো `dangerouslySetInnerHTML` with user data নয়): Home → WebSite + SearchAction; Department → CollectionPage/BreadcrumbList; Course → LearningResource/BreadcrumbList; Question → LearningResource + BreadcrumbList। Admin/auth/account pages `noindex` (`robots: { index: false, follow: false }`) যাচাই করুন। Sitemap/robots ঠিক আছে কিনা যাচাই করুন (থাকলে update, না থাকলে যোগ করুন — owner-এর সাথে সন্দেহ থাকলে জিজ্ঞেস করুন)।
8. Rendering: public data `"use cache"` + `cacheLife` + `cacheTag`; **no `dynamic`/`revalidate` export** (`cacheComponents`)। Images `next/image` explicit width/height, lazy below fold, WebP ≤600px wide; illustrations শুধু empty/error page-এ simple SVG <5KB।
9. States: loading skeletons, empty states, error states — প্রতিটি page-এ। Follow `cacheComponents` rules।
10. Write the tests (do not run): E2E — static pages render at 360px both themes, 404 shows search + links, contact form submit success + validation errors, offline banner appears when offline (mock), metadata/canonical/JSON-LD present on home/department/course/question (parse JSON-LD in test), admin pages have `noindex`।
11. No new libraries। Text only from `messages.ts`; tokens only।

End with: files changed, what I must review manually, commands I should run.

---

## Phase 6 (after launch) — সংক্ষিপ্ত নির্দেশনা

> Phase 6-এর detailed task পরে লেখা হবে (PROJECT.md §7 অনুযায়ী "Detailed tasks are written when the previous phase is accepted")। নিচে শুধু scope ও fixed rules — implementation-এর আগে owner-এর সাথে প্রতিটি item-এর জন্য আলাদা task session-এ নির্দেশনা নিন।

### P6-1: Bulk question importer (CSV manifest + files)

- Read: `UI_PLAN.md` §3.3/§6, `UI_SCREENS.md` Part C8 (wizard pattern reuse), `DATABASE.md` §6।
- Permissions: only `super_admin`। Every import `import_jobs` + `audit_logs`-এ record।
- Manifest CSV + files একসাথে upload; per-row validation (course normalized code, exam identity, file magic bytes/`pdf-lib`, size settings থেকে); valid rows import, invalid skipped with `error_report`; idempotent re-run (duplicate identity/hash skip বা warn — A6-এর rules অনুযায়ী); progress + result summary; preview first 20 rows before import।

### P6-2: Preview image of page 1

- Question page-এ PDF page-1 preview image (server-side render, `StorageAdapter` দিয়ে original access, image public cache-এ শুধু published question-এর জন্য)। Unpublished question-এর preview কখনো public নয়।

### P6-3: Takedown form

- Public takedown request form (`takedown_requests` table ইতিমধ্যে আছে): reporter name/email, reason, optional question link; rate-limit + Zod; super admin `/admin`-এ review করে resolve/reject (audit logged)। Reporter email কখনো public page-এ নয়।

### P6-4: Manager performance report

- Super admin only: per-manager uploads, approvals, returns, downloads (audit + questions data থেকে); date-range filter; কোনো chart library নয় — hand-written SVG বা table।

### P6-5: Request-a-question form

- Public form (student/guest): course code/name, exam year, note; rate-limit + Zod; super admin-এর কাছে list; spam protection owner-এর সাথে ঠিক করুন।

---

## Phase 7 (optional) — Payments

> PROJECT.md §6 অনুযায়ী optional। Payment-ready design ইতিমধ্যে আছে (`site_settings.question_price` default 0, `PaymentAdapter` empty interface, `orders`/`payments` tables)। এই phase শুরু করার আগে owner-এর সাথে gateway (bKash/Nagad/SSLCommerz), webhook verification, refund policy নিয়ে সিদ্ধান্ত নিন — কোনো payment code অনুমান করে লিখবেন না।

### P7-1: PaymentAdapter + order flow

- `PaymentAdapter` interface implement করুন (initiate, verify callback, refund); `canDownload()`-এ payment check যোগ করুন (price > 0 হলে paid order ছাড়া download নয়); প্রতিটি download-এ `price_at_download` + currency record করুন; webhook signature verify করুন server-side; সব mutation audit logged। Tests: permission (unpaid cannot download), webhook tamper rejected, idempotent callback (duplicate callback → single order/payment)।

---

## প্রতিটি টাস্কের শেষে যা দিতে হবে (সব টাস্কে)

1. **Files changed** — প্রতিটি file-এর path সহ।
2. **What to review manually** — বিশেষ করে auth, sessions, `canDownload`, upload validation, file paths, role checks, migrations।
3. **How to verify** — owner-এর চালানোর জন্য commands (AI কোনো command চালাবে না):
   - `npm run lint`
   - `npm run typecheck`
   - `npm run test` (Vitest unit/integration)
   - `npm run test:e2e` (Playwright, mobile viewport) — প্রযোজ্য হলে
   - `npm run build` — UI task-এ
   - Manual: 360px ও 1024px-এ light/dark, keyboard-only walkthrough, permission matrix (guest/student/manager/super_admin)
4. **Anything skipped** — যা করা হয়নি এবং কেন।
