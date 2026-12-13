# CONVENTIONS.md — proshnoarchive.com

Coding rules. The AI must follow these in every task. When unsure, choose the simpler option and ask.

## 1. Folder structure

```
src/
  app/
    (public)/            # indexable pages: home, department, course, question
    (auth)/              # login, signup, verify, reset
    account/             # student area (noindex)
    admin/               # admin panel (noindex)
    api/v1/              # REST routes (thin)
  components/
    ui/                  # primitives (button, input, sheet...) from shadcn/ui
    public/              # public-site components
    admin/               # admin-only components
  server/
    db/                  # Prisma client singleton & DB helpers
    services/            # ALL business logic (QuestionService, DownloadService, AuthService...)
    repositories/        # DB queries only, no business rules
    policies/            # permission checks: canDownload, canEditQuestion, ...
    adapters/            # storage/, mail/, payment/ (interfaces + implementations)
    validators/          # Zod schemas shared by client and server
    env.ts               # validated environment
  lib/                   # pure helpers (slug, format, date, normalize-code)
  styles/                # globals.css (design tokens)
prisma/                  # schema.prisma (mirrors db/ SQL)
tests/                   # unit/, integration/, e2e/
db/                      # raw SQL migrations (source of truth)
```

Dependency direction: `app → services → repositories → db`. Services may call policies and adapters. Repositories never call services. Components never import from `server/` (except server components calling services).

## 2. Naming

- Files: `kebab-case.ts`. React components: `PascalCase` exports, file `kebab-case.tsx`.
- DB: `snake_case`, plural tables, `*_id` foreign keys, `*_at` timestamps. TS: `camelCase` fields (mapped in `prisma/schema.prisma` via `@map` / `@@map`).
- URLs and slugs: lowercase ASCII with hyphens. Course slug from normalized code (`eco-101`).
- Booleans: `isX`, `hasX`, `canX`. Functions: verbs (`createQuestion`, `publishQuestion`).
- Constants: `UPPER_SNAKE_CASE`. Enums mirror the DB enums exactly.

## 3. TypeScript

- `strict: true`, no `any` (use `unknown` + narrowing), no non-null `!` without a comment.
- Validate **all** external input (request body, query, params, env, CSV rows, file metadata) with Zod at the edge. Services receive typed, validated input.
- Return typed results; throw only `AppError` subclasses (below) from services.

## 4. Errors and API shape

```ts
class AppError extends Error {
  code: string;
  status: number;
  details?: unknown;
}
// NotFoundError(404) ValidationError(422) UnauthorizedError(401) ForbiddenError(403)
// ConflictError(409) RateLimitError(429)
```

Every API error response: `{ "error": { "code": "FORBIDDEN", "message": "…", "details": {…} } }`. Success: `{ "data": … }` (lists add `{ "meta": { "page", "pageSize", "total" } }`). User-facing messages are Bengali, from one message catalog; never leak stack traces or SQL.

## 5. Auth and permissions

- Session cookie: `HttpOnly; Secure; SameSite=Lax; Path=/`. Store only the SHA-256 of the session token.
- Passwords: Argon2id. Min 8 chars. Same error for unknown email and wrong password.
- **Every** protected route/action starts with `requireUser()` / `requireRole(...)`; then a policy function from `server/policies`. UI hiding is cosmetic only.
- Policies are pure functions that are unit-tested: `canDownload(user, file)`, `canManageQuestion(user, question)`, etc.
- Rate-limit: login, signup, password reset, email resend, download. Limits come from config.

## 6. Files and downloads

- Upload: check size (from settings), **real type** by magic bytes (`%PDF-`, ZIP + docx structure, UTF-8 text for md), open the PDF with `pdf-lib` to confirm it is valid and not encrypted. Compute SHA-256.
- Storage key is a server-generated UUID path (`2026/<uuid>.pdf`). Never use the client file name in a path.
- Access files only via `StorageAdapter` (`put`, `getStream`, `delete`, `exists`). Never `fs` calls elsewhere.
- Download handler order: authenticate → `canDownload` → watermark (PDF) → stream with `Cache-Control: private, no-store` and `Content-Disposition: attachment` → insert `downloads` row. Limit concurrent watermark jobs (config, default 4).
- **Delivery mechanism (decided B3):** `POST /api/v1/questions/{slug}/download` (body `{ format }`) returns `{ data: { url, expiresInSeconds } }` where `url` is a **single-use, 30-second** `/api/v1/downloads/{token}` link (token stored hashed, used-flag + expiry in the DB). The browser navigates to it (`window.location.assign`); the GET handler re-authenticates, re-runs `canDownload`, verifies the token (unused + unexpired + same user), marks it used, watermarks PDFs via `pdf-lib` (site name + `users.public_id`; failure = no download, never raw fallback, logged with question file id only — no paths/secrets), streams with `Cache-Control: private, no-store`, and writes the `downloads` row (`price_at_download` from settings at that moment). DOCX/MD are served as-is after the same gate. Blob download is avoided (iOS Safari quirks).
- Replace a PDF by updating the same `question_files` row in one transaction (see DATABASE.md).

## 7. Database

- All schema changes are SQL migrations in `db/` applied in order; `prisma/schema.prisma` mirrors them (never use `prisma db push` in production). No manual changes to production DB.
- Use transactions for multi-step writes (publish, replace file, import).
- Queries use Prisma client or parameterized `Prisma.sql` tagged templates. Never use `$queryRawUnsafe`, `$executeRawUnsafe`, or string-built SQL.
- Always filter `deleted_at IS NULL` through repository helpers, never ad hoc.
- Index every foreign key and every column used in a `WHERE`/`ORDER BY` on large tables. Check query plans for search and listing queries.
- Money: `numeric(10,2)`; never floats.

## 8. Frontend

- Server components by default; client components only for interaction. Fetch data in server components via services.
- Public pages: set `generateMetadata`, canonical URL, JSON-LD; use ISR and revalidate on publish.
- Forms: React Hook Form + the shared Zod schema. Show field-level Bengali errors.
- Styling: Tailwind with design tokens from `DESIGN.md`. No hard-coded colors or px values outside tokens.
- All images with width/height; lazy load below the fold; no layout shift.
- Accessibility is a requirement, not polish (labels, focus rings, 44 px targets, contrast).

## 9. Testing

- **Unit (Vitest):** policies, normalization (`normalizeCode`), slug builders, CSV parser, watermark function.
- **Integration:** real PostgreSQL test database; each API area incl. the role × route matrix.
- **E2E (Playwright, mobile viewport):** signup → verify → download; manager upload → admin approve → student download.
- Bug fix = a failing test first.
- A task is not done until `lint`, `typecheck`, and tests pass.

## 10. Git and review

- Work on `main` only: no task branches. The owner makes **all** commits personally, at their own convenience, with small imperative messages (`Add email verification token service`). The AI must never run `git commit` or push; leave all changes uncommitted for the owner.
- Never commit `.env`, uploaded files, dumps, or keys. `.env.example` lists every variable with a dummy value.
- AI summary at the end of each task: files changed · manual review points · how to verify · anything skipped.
- **Owner reviews personally:** auth, session handling, `canDownload`, upload validation, file paths, role checks, migrations.

## 11. Security quick rules

- Escape output (React does); never `dangerouslySetInnerHTML` with user data. JSON-LD is built with `JSON.stringify` from trusted fields.
- Security headers: CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, frame protection.
- Log events, not secrets. Hash IPs before storing. No emails/phones in logs.
- Dependencies: pin via lockfile, run `npm audit` in CI, add new ones only with owner approval.

## 12. Language and content

- UI strings live in one catalog (`src/lib/messages.ts`); Bengali with English terms where natural. No hard-coded user text in components.
- Course codes, `PDF`, `Login` stay in English. Digits: Bengali digits in running text, Latin digits in course codes and years.
- Tone: friendly, simple, never blaming the user; every error ends with what to do next.
