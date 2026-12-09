# DATABASE.md — proshnoarchive.com

PostgreSQL 16+. The SQL in `db/0001_init.sql` is the **source of truth**; the Prisma schema (`prisma/schema.prisma`) mirrors it.
Status: written but **not yet run on a live PostgreSQL**. Task P1-1 must apply it on a clean database and fix any error before anything else is built on it.

## 1. Entity relationships

```mermaid
erDiagram
  faculties ||--o{ departments : has
  departments ||--o{ course_offerings : offers
  programs ||--o{ course_offerings : "level of"
  courses ||--o{ course_offerings : "taught in"
  courses ||--o{ questions : "asked in"
  exams ||--o{ questions : "held in"
  questions ||--o{ question_files : has
  users ||--o{ questions : uploads
  users ||--o{ downloads : makes
  question_files ||--o{ downloads : "downloaded as"
  users ||--o{ manager_departments : "assigned"
  departments ||--o{ manager_departments : "managed by"
  users ||--o{ sessions : has
  users ||--o{ oauth_accounts : links
  users ||--o{ auth_tokens : receives
  users ||--o| two_factor : secures
  users ||--o{ orders : places
  questions ||--o{ orders : "bought as"
  orders ||--o{ payments : paid_by
  users ||--o{ audit_logs : "acts in"
```

## 2. Design decisions

| Decision                                                                       | Why                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `bigint GENERATED ALWAYS AS IDENTITY` primary keys                             | Standard, compact, fast joins. Public URLs use slugs; the watermark uses `users.public_id`, so sequential ids never leak. |
| Questions attach to **course + exam**, never to a department                   | A course shared by many departments needs no duplicate questions. Departments reach questions via `course_offerings`.     |
| `course_offerings` = course × department × program × year (× syllabus session) | Same course can exist in one, several or all departments; "all" is stored as one row per department.                      |
| `courses.code_normalized` (generated) with unique partial index                | `ECO 101`, `eco-101`, `ECO101` cannot become three courses.                                                               |
| `exams` independent of courses                                                 | One exam event (year, session, kind) is shared by all its papers.                                                         |
| `variant` on questions (default `''`)                                          | Allows sets or parts without breaking uniqueness; empty string avoids nullable-unique problems.                           |
| PostgreSQL enums for stable sets                                               | `user_role`, `program_level`, `question_status`, `file_format`, etc. Adding a value is a simple migration.                |
| Soft delete (`deleted_at`) + **partial** unique indexes                        | A deleted row never blocks re-creating the same identity.                                                                 |
| `ON DELETE` is never CASCADE on data tables                                    | Deletion is soft; accidental hard deletes fail loudly.                                                                    |
| `downloads.price_at_download`                                                  | Revenue history stays correct when the price changes later.                                                               |
| `orders`/`payments`/`takedown_requests` created now, unused in v1              | Payment and takedown can be added without reshaping the model.                                                            |
| Session and token **hashes** only                                              | A database leak does not leak live sessions or reset links.                                                               |
| `search_vector` uses the `simple` config + trigram indexes                     | Bengali has no good stemmer in PostgreSQL; names and codes are what users search.                                         |

## 3. Rules enforced inside the database

- Slugs match `^[a-z0-9]+(-[a-z0-9]+)*$`; year ranges, phone format (`01XXXXXXXXX`), session format (`YYYY-YY`), non-negative money and counts.
- A question cannot be `published` without `published_at`, a reviewer, and an active PDF (trigger `trg_questions_require_pdf`).
- The PDF of a published question cannot be soft-deleted (`trg_qfiles_protect_pdf`). **Replace it by updating the same `question_files` row** (`storage_key`, `sha256`, `size_bytes`) in one transaction.
- `manager_departments` accepts only users whose role is `content_manager`.
- `audit_logs` is append-only (update/delete raise an error).
- `updated_at` is maintained by trigger on every mutable table.
- MIME type must match the file format.

## 4. Rules that stay in the application

- Duplicate **file** detection (`sha256` is indexed, not unique, because the same file may legitimately be re-attached after a correction).
- Manager scope: a manager may touch only questions whose course has an offering in an assigned department.
- Daily download limits, rate limits, email-verified check, watermarking.
- Only the super admin may set `published`, `rejected`, `unpublished`.
- Exactly one `super_admin` account (enforce in the user-management service; add a partial unique index later if desired: `CREATE UNIQUE INDEX ON users (role) WHERE role = 'super_admin' AND deleted_at IS NULL`).

## 5. Common queries and the index that serves them

| Query                                              | Index                                                                       |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| Course lookup by code (search box, exact)          | `uq_courses_code`, `ix_courses_code_trgm`                                   |
| Course/department name search (Bengali or English) | `ix_courses_name_*_trgm`, `ix_courses_search`, `ix_departments_name_*_trgm` |
| Courses of a department + program + year           | `ix_offerings_dept_program_year`                                            |
| Published questions of a course                    | `ix_questions_course_status`                                                |
| Latest published questions (home page)             | `ix_questions_published_at`                                                 |
| Review queue (`in_review`, oldest first)           | `ix_questions_status_created`                                               |
| Downloads today for a user (daily limit)           | `ix_downloads_user_created`                                                 |
| Duplicate file check                               | `ix_qfiles_sha256`                                                          |
| Audit trail of one entity                          | `ix_audit_entity`                                                           |

Public listing/search should read from `v_public_questions` (published, not deleted, with `has_docx` / `has_md`).

## 6. Importer formats (CSV, UTF-8)

**departments:** `faculty_slug, code, slug, name_bn, name_en, sort_order` — `code` is a short course-style identifier (e.g. `ECO`); see `db/0002_department_code.sql`, the migration seed in `db/0003_seed_departments.sql`, and the idempotent re-seed CSV in `db/seed/36_departments.csv`.

**course_offerings:** `course_code, course_name_bn, course_name_en, credit, department_slug, program_slug, academic_year, semester, syllabus_session`

- `department_slug = ALL` expands to every active department.
- A course is created once (by normalized code); later rows only add offerings.
- Import is idempotent: re-running the same file creates no duplicates. Row errors are collected in `import_jobs.error_report`; valid rows still import.

## 7. Operating notes

- Migrations only through the migration tool; never edit production by hand.
- Back up nightly with `pg_dump` to a location outside the VPS; test a restore monthly.
- `downloads` and `audit_logs` grow fastest. Consider monthly partitioning or archiving after millions of rows (not needed at launch).
- Run `ANALYZE` after bulk imports; check `EXPLAIN` on search and listing queries once real data is loaded.
- Known open point: if the auth library (Auth.js / Better Auth) insists on its own session/account tables, keep `users` as designed and let the library's adapter map to it; drop the duplicate tables (`sessions`, `oauth_accounts`, `auth_tokens`) from the migration in that case.
