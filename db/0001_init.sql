-- =============================================================================
-- proshnoarchive.com  |  0001_init.sql  |  PostgreSQL 16+
-- Source of truth for the database. Drizzle/Prisma schema must mirror this file.
-- Conventions: see DATABASE.md. Not yet executed against a live PostgreSQL:
-- Phase 1 task P1-1 must run it on a clean database and fix any error first.
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;

-- -----------------------------------------------------------------------------
-- Enumerated types
-- -----------------------------------------------------------------------------
CREATE TYPE user_role       AS ENUM ('student', 'content_manager', 'super_admin');
CREATE TYPE program_level   AS ENUM ('honours', 'degree_pass', 'masters_prelim', 'masters_final');
CREATE TYPE exam_kind       AS ENUM ('regular', 'improvement', 'special');
CREATE TYPE question_status AS ENUM ('draft', 'in_review', 'published', 'rejected', 'unpublished');
CREATE TYPE file_format     AS ENUM ('pdf', 'docx', 'md');
CREATE TYPE auth_token_type AS ENUM ('email_verify', 'password_reset');
CREATE TYPE job_status      AS ENUM ('pending', 'running', 'completed', 'failed');
CREATE TYPE order_status    AS ENUM ('pending', 'paid', 'failed', 'refunded');
CREATE TYPE payment_status  AS ENUM ('initiated', 'succeeded', 'failed', 'refunded');
CREATE TYPE takedown_status AS ENUM ('open', 'resolved', 'rejected');

-- -----------------------------------------------------------------------------
-- Generic trigger functions
-- -----------------------------------------------------------------------------
CREATE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE FUNCTION forbid_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END;
$$;

-- -----------------------------------------------------------------------------
-- Academic structure
-- -----------------------------------------------------------------------------
CREATE TABLE faculties (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        text        NOT NULL,
  name_bn     text        NOT NULL,
  name_en     text        NOT NULL,
  sort_order  integer     NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz,
  CONSTRAINT ck_faculties_slug CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
CREATE UNIQUE INDEX uq_faculties_slug ON faculties (slug) WHERE deleted_at IS NULL;

CREATE TABLE departments (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  faculty_id  bigint      REFERENCES faculties (id),
  slug        text        NOT NULL,
  name_bn     text        NOT NULL,
  name_en     text        NOT NULL,
  sort_order  integer     NOT NULL DEFAULT 0,
  is_active   boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz,
  CONSTRAINT ck_departments_slug CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
CREATE UNIQUE INDEX uq_departments_slug ON departments (slug) WHERE deleted_at IS NULL;
CREATE INDEX ix_departments_faculty ON departments (faculty_id);
CREATE INDEX ix_departments_name_bn_trgm ON departments USING gin (name_bn gin_trgm_ops);
CREATE INDEX ix_departments_name_en_trgm ON departments USING gin (name_en gin_trgm_ops);

CREATE TABLE programs (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  level           program_level NOT NULL,
  slug            text          NOT NULL,
  name_bn         text          NOT NULL,
  name_en         text          NOT NULL,
  duration_years  smallint      NOT NULL,
  sort_order      integer       NOT NULL DEFAULT 0,
  created_at      timestamptz   NOT NULL DEFAULT now(),
  updated_at      timestamptz   NOT NULL DEFAULT now(),
  deleted_at      timestamptz,
  CONSTRAINT ck_programs_slug CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT ck_programs_duration CHECK (duration_years BETWEEN 1 AND 4)
);
CREATE UNIQUE INDEX uq_programs_slug ON programs (slug) WHERE deleted_at IS NULL;

-- A course exists once; its link to departments lives in course_offerings.
CREATE TABLE courses (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code             text        NOT NULL,
  -- "ECO 101", "eco-101" and "ECO101" are the same course.
  code_normalized  text GENERATED ALWAYS AS (upper(regexp_replace(code, '[\s\-_.]+', '', 'g'))) STORED,
  name_bn          text,
  name_en          text,
  credit           numeric(3,1),
  -- Bengali text has no stemming; 'simple' config tokenizes on whitespace/punctuation only.
  search_vector    tsvector GENERATED ALWAYS AS (
                     to_tsvector('simple'::regconfig,
                       coalesce(code, '') || ' ' || coalesce(name_bn, '') || ' ' || coalesce(name_en, ''))
                   ) STORED,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz,
  CONSTRAINT ck_courses_code CHECK (char_length(btrim(code)) BETWEEN 2 AND 30),
  CONSTRAINT ck_courses_has_name CHECK (name_bn IS NOT NULL OR name_en IS NOT NULL),
  CONSTRAINT ck_courses_credit CHECK (credit IS NULL OR credit >= 0)
);
CREATE UNIQUE INDEX uq_courses_code ON courses (code_normalized) WHERE deleted_at IS NULL;
CREATE INDEX ix_courses_code_trgm    ON courses USING gin (code_normalized gin_trgm_ops);
CREATE INDEX ix_courses_name_bn_trgm ON courses USING gin (name_bn gin_trgm_ops);
CREATE INDEX ix_courses_name_en_trgm ON courses USING gin (name_en gin_trgm_ops);
CREATE INDEX ix_courses_search       ON courses USING gin (search_vector);

-- Many-to-many: a course may belong to one, several or all departments.
-- "All departments" is stored as one row per department (the importer expands it).
CREATE TABLE course_offerings (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id         bigint   NOT NULL REFERENCES courses (id),
  department_id     bigint   NOT NULL REFERENCES departments (id),
  program_id        bigint   NOT NULL REFERENCES programs (id),
  academic_year     smallint NOT NULL,
  semester          smallint,
  syllabus_session  text,                       -- e.g. '2017-18'; NULL = not specified
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  CONSTRAINT ck_offerings_year CHECK (academic_year BETWEEN 1 AND 4),
  CONSTRAINT ck_offerings_semester CHECK (semester IS NULL OR semester BETWEEN 1 AND 2),
  CONSTRAINT ck_offerings_session CHECK (syllabus_session IS NULL OR syllabus_session ~ '^[0-9]{4}-[0-9]{2}$')
);
CREATE UNIQUE INDEX uq_course_offerings
  ON course_offerings (course_id, department_id, program_id, (COALESCE(syllabus_session, '')))
  WHERE deleted_at IS NULL;
CREATE INDEX ix_offerings_course ON course_offerings (course_id);
CREATE INDEX ix_offerings_dept_program_year ON course_offerings (department_id, program_id, academic_year);

-- An exam event, independent of any course.
CREATE TABLE exams (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  exam_year      smallint  NOT NULL,
  session_label  text,                          -- academic session, e.g. '2020-21'
  kind           exam_kind NOT NULL DEFAULT 'regular',
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz,
  CONSTRAINT ck_exams_year CHECK (exam_year BETWEEN 1990 AND 2100),
  CONSTRAINT ck_exams_session CHECK (session_label IS NULL OR session_label ~ '^[0-9]{4}-[0-9]{2}$')
);
CREATE UNIQUE INDEX uq_exams
  ON exams (exam_year, (COALESCE(session_label, '')), kind)
  WHERE deleted_at IS NULL;

-- -----------------------------------------------------------------------------
-- Users and authentication
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  public_id          text        NOT NULL,      -- shown in PDF watermark; app-generated, non-sequential
  name               text        NOT NULL,
  email              citext      NOT NULL,
  email_verified_at  timestamptz,
  phone              text,                      -- normalized '01XXXXXXXXX'
  phone_verified     boolean     NOT NULL DEFAULT false,  -- stays false until SMS OTP exists
  password_hash      text,                      -- NULL for Google-only accounts
  role               user_role   NOT NULL DEFAULT 'student',
  department_id      bigint      REFERENCES departments (id),
  academic_year      smallint,
  college_name       text,
  is_active          boolean     NOT NULL DEFAULT true,
  last_login_at      timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz,
  CONSTRAINT ck_users_name CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  CONSTRAINT ck_users_phone CHECK (phone IS NULL OR phone ~ '^01[3-9][0-9]{8}$'),
  CONSTRAINT ck_users_year CHECK (academic_year IS NULL OR academic_year BETWEEN 1 AND 4),
  CONSTRAINT ck_users_public_id CHECK (public_id ~ '^[A-Z0-9]{6,16}$')
);
CREATE UNIQUE INDEX uq_users_email     ON users (email)     WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_users_public_id ON users (public_id);
CREATE INDEX ix_users_role       ON users (role) WHERE deleted_at IS NULL;
CREATE INDEX ix_users_department ON users (department_id);

CREATE TABLE oauth_accounts (
  id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id              bigint      NOT NULL REFERENCES users (id),
  provider             text        NOT NULL,
  provider_account_id  text        NOT NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_oauth_provider CHECK (provider IN ('google')),
  CONSTRAINT uq_oauth_provider_account UNIQUE (provider, provider_account_id)
);
CREATE INDEX ix_oauth_user ON oauth_accounts (user_id);

-- Session id = SHA-256 hex of the cookie token (the raw token is never stored).
CREATE TABLE sessions (
  id            text        PRIMARY KEY,
  user_id       bigint      NOT NULL REFERENCES users (id),
  expires_at    timestamptz NOT NULL,
  ip_hash       text,
  user_agent    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  revoked_at    timestamptz,
  CONSTRAINT ck_sessions_id CHECK (id ~ '^[0-9a-f]{64}$')
);
CREATE INDEX ix_sessions_user ON sessions (user_id);
CREATE INDEX ix_sessions_expires ON sessions (expires_at);

-- One-time tokens (email verification, password reset); only the hash is stored.
CREATE TABLE auth_tokens (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint          NOT NULL REFERENCES users (id),
  type        auth_token_type NOT NULL,
  token_hash  text            NOT NULL,
  expires_at  timestamptz     NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz     NOT NULL DEFAULT now(),
  CONSTRAINT uq_auth_tokens_hash UNIQUE (token_hash)
);
CREATE INDEX ix_auth_tokens_user_type ON auth_tokens (user_id, type);

CREATE TABLE two_factor (
  user_id               bigint PRIMARY KEY REFERENCES users (id),
  secret_encrypted      text        NOT NULL,   -- AES-GCM encrypted TOTP secret
  enabled_at            timestamptz,
  recovery_code_hashes  text[]      NOT NULL DEFAULT '{}',
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

-- Departments a content manager may upload to.
CREATE TABLE manager_departments (
  user_id        bigint      NOT NULL REFERENCES users (id),
  department_id  bigint      NOT NULL REFERENCES departments (id),
  assigned_by    bigint      REFERENCES users (id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, department_id)
);
CREATE INDEX ix_manager_departments_dept ON manager_departments (department_id);

CREATE FUNCTION ensure_manager_role() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.user_id AND role = 'content_manager') THEN
    RAISE EXCEPTION 'user % is not a content_manager', NEW.user_id USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_manager_departments_role
  BEFORE INSERT OR UPDATE ON manager_departments
  FOR EACH ROW EXECUTE FUNCTION ensure_manager_role();

-- -----------------------------------------------------------------------------
-- Questions and files
-- -----------------------------------------------------------------------------
CREATE TABLE questions (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id       bigint          NOT NULL REFERENCES courses (id),
  exam_id         bigint          NOT NULL REFERENCES exams (id),
  variant         text            NOT NULL DEFAULT '',   -- '' normally; 'set-a', 'part-2' etc. when needed
  slug            text            NOT NULL,
  status          question_status NOT NULL DEFAULT 'draft',
  uploaded_by     bigint          NOT NULL REFERENCES users (id),
  reviewed_by     bigint          REFERENCES users (id),
  reviewed_at     timestamptz,
  review_note     text,
  published_at    timestamptz,
  download_count  integer         NOT NULL DEFAULT 0,
  created_at      timestamptz     NOT NULL DEFAULT now(),
  updated_at      timestamptz     NOT NULL DEFAULT now(),
  deleted_at      timestamptz,
  CONSTRAINT ck_questions_slug CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT ck_questions_variant CHECK (variant ~ '^[a-z0-9]*(-[a-z0-9]+)*$'),
  CONSTRAINT ck_questions_published_at CHECK (status <> 'published' OR published_at IS NOT NULL),
  CONSTRAINT ck_questions_reviewed CHECK (status NOT IN ('published', 'rejected') OR reviewed_by IS NOT NULL),
  CONSTRAINT ck_questions_download_count CHECK (download_count >= 0)
);
CREATE UNIQUE INDEX uq_questions_identity ON questions (course_id, exam_id, variant) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_questions_slug     ON questions (slug) WHERE deleted_at IS NULL;
CREATE INDEX ix_questions_course_status ON questions (course_id, status);
CREATE INDEX ix_questions_exam          ON questions (exam_id);
CREATE INDEX ix_questions_status_created ON questions (status, created_at DESC);
CREATE INDEX ix_questions_published_at  ON questions (published_at DESC) WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX ix_questions_uploaded_by   ON questions (uploaded_by);

CREATE TABLE question_files (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  question_id    bigint      NOT NULL REFERENCES questions (id),
  format         file_format NOT NULL,
  storage_key    text        NOT NULL,          -- opaque key, e.g. '2026/<uuid>.pdf'
  original_name  text        NOT NULL,
  mime_type      text        NOT NULL,
  size_bytes     bigint      NOT NULL,
  sha256         text        NOT NULL,
  uploaded_by    bigint      NOT NULL REFERENCES users (id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz,
  CONSTRAINT ck_qfiles_size CHECK (size_bytes > 0),
  CONSTRAINT ck_qfiles_sha256 CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  CONSTRAINT ck_qfiles_key CHECK (storage_key !~ '\.\.' AND storage_key !~ '^/'),
  CONSTRAINT ck_qfiles_mime CHECK (
    (format = 'pdf'  AND mime_type = 'application/pdf') OR
    (format = 'docx' AND mime_type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') OR
    (format = 'md'   AND mime_type IN ('text/markdown', 'text/plain'))
  )
);
CREATE UNIQUE INDEX uq_qfiles_question_format ON question_files (question_id, format) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_qfiles_storage_key     ON question_files (storage_key);
CREATE INDEX ix_qfiles_sha256 ON question_files (sha256);   -- duplicate detection (checked in the app)

-- Rule: a question cannot be published without an active PDF.
CREATE FUNCTION enforce_pdf_before_publish() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'published' AND NOT EXISTS (
    SELECT 1 FROM question_files qf
    WHERE qf.question_id = NEW.id AND qf.format = 'pdf' AND qf.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'question % cannot be published without a PDF', NEW.id USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_questions_require_pdf
  BEFORE INSERT OR UPDATE OF status ON questions
  FOR EACH ROW EXECUTE FUNCTION enforce_pdf_before_publish();

-- Rule: the PDF of a published question cannot be deleted. To replace it,
-- UPDATE the same row (storage_key, sha256, size_bytes) inside one transaction.
CREATE FUNCTION protect_published_pdf() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL AND NEW.format = 'pdf'
     AND EXISTS (SELECT 1 FROM questions q
                 WHERE q.id = NEW.question_id AND q.status = 'published' AND q.deleted_at IS NULL) THEN
    RAISE EXCEPTION 'cannot delete the PDF of a published question (%)', NEW.question_id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_qfiles_protect_pdf
  BEFORE UPDATE OF deleted_at ON question_files
  FOR EACH ROW EXECUTE FUNCTION protect_published_pdf();

-- -----------------------------------------------------------------------------
-- Downloads, settings, audit, imports
-- -----------------------------------------------------------------------------
CREATE TABLE downloads (
  id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id             bigint        NOT NULL REFERENCES users (id),
  question_file_id    bigint        NOT NULL REFERENCES question_files (id),
  price_at_download   numeric(10,2) NOT NULL DEFAULT 0,   -- price in force at that moment
  currency            char(3)       NOT NULL DEFAULT 'BDT',
  ip_hash             text,
  user_agent          text,
  created_at          timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT ck_downloads_price CHECK (price_at_download >= 0)
);
CREATE INDEX ix_downloads_user_created ON downloads (user_id, created_at DESC);  -- daily limit + history
CREATE INDEX ix_downloads_file         ON downloads (question_file_id);
CREATE INDEX ix_downloads_created      ON downloads (created_at);

CREATE TABLE site_settings (
  key          text        PRIMARY KEY,
  value        jsonb       NOT NULL,
  description  text,
  updated_by   bigint      REFERENCES users (id),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_settings_key CHECK (key ~ '^[a-z][a-z0-9_]*$')
);

CREATE TABLE audit_logs (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id     bigint      REFERENCES users (id),
  action       text        NOT NULL,              -- e.g. 'question.publish'
  entity_type  text        NOT NULL,
  entity_id    text        NOT NULL,
  before_data  jsonb,
  after_data   jsonb,
  ip_hash      text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_audit_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX ix_audit_actor_created ON audit_logs (actor_id, created_at DESC);
CREATE INDEX ix_audit_created ON audit_logs (created_at DESC);
CREATE TRIGGER trg_audit_logs_append_only
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION forbid_mutation();

CREATE TABLE import_jobs (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type          text        NOT NULL,             -- 'departments' | 'courses' | 'course_offerings'
  file_name     text        NOT NULL,
  status        job_status  NOT NULL DEFAULT 'pending',
  total_rows    integer     NOT NULL DEFAULT 0,
  ok_rows       integer     NOT NULL DEFAULT 0,
  failed_rows   integer     NOT NULL DEFAULT 0,
  error_report  jsonb,
  created_by    bigint      NOT NULL REFERENCES users (id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  finished_at   timestamptz,
  CONSTRAINT ck_import_type CHECK (type IN ('departments', 'courses', 'course_offerings'))
);
CREATE INDEX ix_import_jobs_created ON import_jobs (created_at DESC);

-- -----------------------------------------------------------------------------
-- Reserved for later phases (created now so the model is stable; unused in v1)
-- -----------------------------------------------------------------------------
CREATE TABLE orders (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      bigint        NOT NULL REFERENCES users (id),
  question_id  bigint        NOT NULL REFERENCES questions (id),
  amount       numeric(10,2) NOT NULL,
  currency     char(3)       NOT NULL DEFAULT 'BDT',
  status       order_status  NOT NULL DEFAULT 'pending',
  created_at   timestamptz   NOT NULL DEFAULT now(),
  updated_at   timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT ck_orders_amount CHECK (amount >= 0)
);
CREATE INDEX ix_orders_user_question ON orders (user_id, question_id);
-- one paid order per user per question
CREATE UNIQUE INDEX uq_orders_paid ON orders (user_id, question_id) WHERE status = 'paid';

CREATE TABLE payments (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id         bigint         NOT NULL REFERENCES orders (id),
  gateway          text           NOT NULL,        -- 'bkash' | 'nagad' | 'sslcommerz'
  gateway_trx_id   text,
  amount           numeric(10,2)  NOT NULL,
  status           payment_status NOT NULL DEFAULT 'initiated',
  raw_payload      jsonb,
  created_at       timestamptz    NOT NULL DEFAULT now(),
  updated_at       timestamptz    NOT NULL DEFAULT now(),
  CONSTRAINT ck_payments_amount CHECK (amount >= 0),
  CONSTRAINT ck_payments_gateway CHECK (gateway IN ('bkash', 'nagad', 'sslcommerz'))
);
CREATE INDEX ix_payments_order ON payments (order_id);
CREATE UNIQUE INDEX uq_payments_gateway_trx ON payments (gateway, gateway_trx_id) WHERE gateway_trx_id IS NOT NULL;

CREATE TABLE takedown_requests (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  question_id     bigint          REFERENCES questions (id),
  reporter_name   text,
  reporter_email  citext          NOT NULL,
  reason          text            NOT NULL,
  status          takedown_status NOT NULL DEFAULT 'open',
  resolved_by     bigint          REFERENCES users (id),
  resolved_at     timestamptz,
  created_at      timestamptz     NOT NULL DEFAULT now(),
  updated_at      timestamptz     NOT NULL DEFAULT now()
);
CREATE INDEX ix_takedown_status ON takedown_requests (status, created_at DESC);

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'faculties', 'departments', 'programs', 'courses', 'course_offerings', 'exams',
    'users', 'two_factor', 'questions', 'question_files', 'site_settings',
    'orders', 'payments', 'takedown_requests'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- Read model for public listing/search
-- -----------------------------------------------------------------------------
CREATE VIEW v_public_questions AS
SELECT
  q.id,
  q.slug,
  q.variant,
  q.published_at,
  q.download_count,
  c.id             AS course_id,
  c.code           AS course_code,
  c.name_bn        AS course_name_bn,
  c.name_en        AS course_name_en,
  e.id             AS exam_id,
  e.exam_year,
  e.session_label,
  e.kind           AS exam_kind,
  EXISTS (SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'docx' AND f.deleted_at IS NULL) AS has_docx,
  EXISTS (SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'md'   AND f.deleted_at IS NULL) AS has_md
FROM questions q
JOIN courses c ON c.id = q.course_id AND c.deleted_at IS NULL
JOIN exams   e ON e.id = q.exam_id   AND e.deleted_at IS NULL
WHERE q.status = 'published' AND q.deleted_at IS NULL;

-- -----------------------------------------------------------------------------
-- Seed data
-- -----------------------------------------------------------------------------
INSERT INTO programs (level, slug, name_bn, name_en, duration_years, sort_order) VALUES
  ('honours',        'honours',        'অনার্স',                 'Honours',               4, 1),
  ('degree_pass',    'degree-pass',    'ডিগ্রি (পাস)',            'Degree (Pass)',         3, 2),
  ('masters_prelim', 'masters-prelim', 'মাস্টার্স প্রিলিমিনারি',   'Masters Preliminary',   1, 3),
  ('masters_final',  'masters-final',  'মাস্টার্স ফাইনাল',        'Masters Final',         1, 4);

INSERT INTO site_settings (key, value, description) VALUES
  ('question_price',       '0',                     'Price per question (BDT). 0 = free.'),
  ('currency',             '"BDT"',                 'Currency code for prices.'),
  ('daily_download_limit', '50',                    'Max downloads per user per day. 0 = unlimited.'),
  ('google_login_enabled', 'false',                 'Show Google sign-in once credentials are configured.'),
  ('registration_open',    'true',                  'Allow new student sign-ups.'),
  ('max_upload_mb',        '25',                    'Maximum upload size per file in MB.'),
  ('watermark_text',       '"proshnoarchive.com"',  'Text stamped on every downloaded PDF.');

COMMIT;
