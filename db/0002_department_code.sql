-- =============================================================================
-- proshnoarchive.com  |  0002_department_code.sql  |  PostgreSQL 16+
-- Adds a short course-style code (e.g. ECO, CSE) to each department.
-- =============================================================================

BEGIN;

ALTER TABLE departments ADD COLUMN code text;

-- Backfill existing rows from the slug before making the column required.
UPDATE departments
SET code = upper(left(regexp_replace(slug, '-.*$', ''), 10))
WHERE code IS NULL;

ALTER TABLE departments ALTER COLUMN code SET NOT NULL;

ALTER TABLE departments
  ADD CONSTRAINT ck_departments_code CHECK (code ~ '^[A-Z0-9]{2,10}$');

CREATE UNIQUE INDEX uq_departments_code ON departments (code) WHERE deleted_at IS NULL;

COMMIT;
