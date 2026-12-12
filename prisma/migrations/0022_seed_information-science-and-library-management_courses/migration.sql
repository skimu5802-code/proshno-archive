-- =============================================================================
-- proshnoarchive.com  |  0022_seed_information-science-and-library-management_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : social-science (সমাজবিজ্ঞান অনুষদ / Social Science)
--   code         : 3801
--   slug         : information-science-and-library-management
--   name_bn      : তথ্যবিজ্ঞান ও গ্রন্থাগার ব্যবস্থাপনা
--   name_en      : Information Science & Library Management
--   sort_order   : 16
--
-- HOW TO FILL THIS FILE:
--   1. Take the department syllabus PDF (year 1 to masters) and extract every
--      course: code, name_bn, name_en, credit, program, academic_year,
--      semester (NULL if none), syllabus_session (YYYY-YY), course_type.
--   2. course_type is per offering: 'core' or 'optional'. The same course can
--      be core in this department and optional in another.
--   3. program_slug values in DB: honours, degree-pass, masters-prelim,
--      masters-final. (Source PDFs may say bsc-honours / msc-final — map them:
--      bsc-honours -> honours, msc-final -> masters-final.)
--   4. Fill the COURSES and OFFERINGS blocks below, mirror this file to
--      prisma/migrations/0022_seed_information-science-and-library-management_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0022_seed_information-science-and-library-management_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- TODO: fill from the syllabus PDF. Example:
-- INSERT INTO courses (code, name_bn, name_en, credit) VALUES
--   ('000000', 'কোর্সের বাংলা নাম', 'Course English Name', 4)
-- ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
--   name_bn = EXCLUDED.name_bn,
--   name_en = EXCLUDED.name_en,
--   credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- TODO: fill from the syllabus PDF. Example:
-- INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
-- SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
-- FROM (VALUES
--   ('000000', 'information-science-and-library-management', 'honours', 1, NULL, '2024-25', 'core')
-- ) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
-- JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
-- JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
-- JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
-- ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;