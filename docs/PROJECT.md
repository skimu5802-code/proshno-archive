# PROJECT.md — proshnoarchive.com

> Give this file, `CONVENTIONS.md`, `DATABASE.md` (and `DESIGN.md` for UI work) to the AI at the start of every session.
> If anything here conflicts with a request, stop and ask the owner. Do not guess.

## 1. What we are building

A question-paper archive for **Bangladesh National University (NU)**: past exam questions of **36 departments**, covering Honours (years 1–4), Degree (Pass), and Masters (preliminary and final).

- Students browse and search **without logging in**; **downloading requires login**.
- Content managers upload questions; the super admin reviews and publishes.
- Free in v1. The system must be **payment-ready** (a price setting that is 0 today).
- Mobile-first for both the public site and the admin panel. Primary growth channel: Google search (SEO is a core feature).

Owner is the developer/reviewer. **AI writes the code**; owner reviews diffs, especially auth, permissions, file handling.

## 2. Roles

| Role                        | Can                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Guest                       | Browse, search, view listings and question pages. Cannot download.                                                  |
| `student`                   | Everything a guest can + download (email must be verified), manage own profile, see own download history.           |
| `content_manager`           | Create/edit **draft** questions for courses in **assigned departments only**; submit for review. Cannot publish.    |
| `super_admin` (exactly one) | Everything: departments/courses/offerings, managers, users, review and publish, settings, audit log. 2FA mandatory. |

Managers are created only by the super admin. Public sign-up always creates `student`.

## 3. Decisions (fixed)

- Stack: **Next.js (App Router) + TypeScript + PostgreSQL 16 + Prisma**, Tailwind + shadcn/ui, Zod, Vitest, Playwright.
- No Docker. Production: Node.js LTS under PM2/systemd, native PostgreSQL, Caddy/Nginx, Cloudflare in front. Deploy from GitHub to the owner's VPS later.
- Auth: email + password (Argon2id), email verification, password reset, Google OAuth (feature-flagged until credentials exist). Phone number is collected, **never verified**, shown as unverified.
- Optional profile fields: department, academic year, college name.
- Files: **PDF required**, DOCX and Markdown optional. Stored on local disk behind a `StorageAdapter` (later S3/R2). Never under a public path.
- Downloaded PDFs are watermarked per request: site name + user `public_id`. DOCX/MD are served as-is.
- Language: Bengali-first UI with English terms and course codes unchanged. One URL set (no `/bn` `/en`).
- Search v1: PostgreSQL full text (`simple` config) + `pg_trgm`. No OCR. Later: Meilisearch/Typesense when Markdown content exists.
- Payment: `site_settings.question_price` (default 0). All downloads pass through `canDownload()`. `PaymentAdapter` is an empty interface in v1.
- Native mobile app: undecided. Keep business logic in services and expose a versioned REST API (`/api/v1`) so an app can reuse it. PWA first.

## 4. Business rules (must be enforced server-side)

1. **Course identity:** one course per normalized code (`ECO 101` = `eco-101`). A course links to departments through `course_offerings` (many-to-many, per program/year/syllabus session).
2. **Question identity:** one question per `(course, exam, variant)`. Exam = `(exam_year, session_label, kind)`.
3. **Status flow:** `draft → in_review → published`; reviewer may `rejected` (with note); published may become `unpublished`. Only `super_admin` sets `published`, `rejected`, `unpublished`.
4. **Publish gate:** no publish without an active PDF (also enforced by DB trigger). The PDF of a published question is replaced in place, never deleted.
5. **Manager scope:** a manager may only create/edit questions whose course has an offering in one of their assigned departments (`manager_departments`).
6. **Duplicates:** block upload if the same `(course, exam, variant)` exists, and warn if the SHA-256 matches any existing file.
7. **Download gate:** every download goes through `canDownload(user, questionFile)`: active account, verified email, question published, daily limit not exceeded, (future) payment. Each download writes a `downloads` row with `price_at_download`.
8. **Watermark failure** means **no download** (never fall back to the raw file). Show an error and log it.
9. **Soft delete** everywhere except append-only tables. Public pages never show soft-deleted or unpublished rows.
10. **Audit:** every admin/manager mutation writes `audit_logs` (who, action, entity, before/after).
11. **Settings** (`site_settings`): `question_price`, `currency`, `daily_download_limit`, `google_login_enabled`, `registration_open`, `max_upload_mb`, `watermark_text`. Read through a settings service with a short cache.

## 5. Routes

Public (server-rendered, ISR, indexable):
`/` · `/{department-slug}` · `/{department-slug}/{program-slug}/{year}` · `/course/{code-slug}` · `/question/{slug}`

Auth and account: `/login` · `/signup` · `/verify-email` · `/forgot-password` · `/reset-password` · `/account` (noindex)

Admin (noindex): `/admin` · `/admin/login` · `/admin/questions` · `/admin/questions/new` · `/admin/review` · `/admin/departments` · `/admin/courses` · `/admin/imports` · `/admin/users` · `/admin/managers` · `/admin/settings` · `/admin/audit`

API: `/api/v1/*` (auth, questions search, download, admin CRUD). All input validated with Zod; all errors in one JSON shape (see CONVENTIONS.md).

## 6. Scope

**MVP (Phases 0–5):** public site, auth, watermarked download with daily limit, admin panel (structure CRUD + CSV import, question upload + review workflow, users/managers, settings, audit log), SEO foundations, backups, monitoring.

**Phase 6 (after launch):** bulk question importer (CSV manifest + files), preview image of page 1, takedown form, manager performance report, request-a-question form.

**Phase 7 (optional):** payments (bKash/Nagad/SSLCommerz), orders, webhooks, refunds.

**Out of scope now:** OCR, SMS OTP, ads, comments, forums, native apps.

## 7. Phases and first tasks

Each task = one session, one reviewed diff. All work goes directly to `main`; the owner makes **all** commits personally at their own convenience, and the AI never commits. Every task lists its **done** condition.

### Phase 0 — Foundation (2–3 days)

- **P0-1** Create Next.js + TS project, ESLint, Prettier, Vitest, Playwright, Tailwind, shadcn/ui, folder structure from CONVENTIONS.md. _Done:_ `npm run dev`, `lint`, `typecheck`, `test` all pass on an empty app.
- **P0-2** Env handling (`src/server/env.ts`, Zod-validated), `.env.example`, no secrets in git. _Done:_ app refuses to start with missing required env.
- **P0-3** GitHub Actions CI: lint, typecheck, unit tests. _Done:_ green on a pull request.
- **P0-4** Design tokens + base layout from DESIGN.md (fonts, colors, light/dark, mobile shell). _Done:_ a demo page renders correctly at 360 px in both themes.

### Phase 1 — Database and auth (7–10 days)

- **P1-1** Run `db/0001_init.sql` on a clean PostgreSQL; fix errors; mirror it in Prisma schema (`prisma/schema.prisma`) and set up the Prisma client; set up migrations. _Done:_ migration applies from scratch, Prisma client types match the SQL, a test inserts and reads each table.
- **P1-2** Seed 36 departments (owner supplies list) via the importer format. _Done:_ idempotent seed.
- **P1-3** Signup, email verification, login, logout, sessions (hashed session id). _Done:_ tests for each flow, including expired and reused tokens.
- **P1-4** Password reset, login rate limiting. _Done:_ tests; reset revokes all sessions.
- **P1-5** Google OAuth behind `google_login_enabled`. _Done:_ hidden when disabled.
- **P1-6** Role middleware and a **permission test matrix** (every route × every role). _Done:_ matrix test passes.
- **P1-7** Super admin creation script + TOTP 2FA. _Done:_ admin cannot reach `/admin` without 2FA.

### Later phases

Detailed tasks are written when the previous phase is accepted, using the same format.

## 8. Rules for the AI (read carefully)

1. Follow `CONVENTIONS.md`. Do not add libraries, change the schema, or alter the folder structure without asking.
2. Business logic lives in **services**. Route handlers and React components only validate input, call a service, and render the result.
3. Write the **tests first** for auth, permissions, downloads and uploads.
4. Never put a secret, token or file path in client code or logs. Never trust the client for role, ownership or price.
5. Prefer small, boring, readable code. No clever abstractions.
6. Finish each task by listing: files changed, what to review manually, how to verify.
7. If a requirement is unclear, ask one precise question instead of guessing.
