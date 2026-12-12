-- =============================================================================
-- proshnoarchive.com  |  0006_course_type.sql  |  PostgreSQL 16+
-- Adds core/optional classification per offering. The same course can be
-- core in one department and optional in another, so the type lives on
-- course_offerings (not on courses). Existing rows default to 'core'.
-- =============================================================================

BEGIN;

CREATE TYPE course_type AS ENUM ('core', 'optional');

ALTER TABLE course_offerings
  ADD COLUMN course_type course_type NOT NULL DEFAULT 'core';

COMMIT;
