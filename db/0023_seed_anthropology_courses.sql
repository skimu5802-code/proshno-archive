-- =============================================================================
-- proshnoarchive.com  |  0023_seed_anthropology_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : social-science (সমাজবিজ্ঞান অনুষদ / Social Science)
--   code         : 4001
--   slug         : anthropology
--   name_bn      : নৃবিজ্ঞান
--   name_en      : Anthropology
--   sort_order   : 17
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
--      prisma/migrations/0023_seed_anthropology_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0023_seed_anthropology_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 44 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212209', 'অর্থনীতির মূলনীতি', 'Principles of Economics', 4),
  ('214001', 'নৃবিজ্ঞান পরিচিতি', 'Introduction to Anthropology', 4),
  ('214003', 'জ্ঞাতিসম্পর্ক', 'Kinship', 4),
  ('214005', 'জৈব নৃবিজ্ঞান ও প্রত্নতত্ত্ব পরিচিতি', 'Introduction to Biological Anthropology and Archaeology', 4),
  ('214007', 'অন্যান্য সংস্কৃতি', 'Other Cultures', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('224001', 'প্রাথমিক নৃবৈজ্ঞানিক তত্ত্ব', 'Early Anthropological Theory', 4),
  ('224003', 'গবেষণা পদ্ধতি-১', 'Research Methodology-I', 4),
  ('224005', 'অর্থনৈতিক নৃবিজ্ঞান', 'Economic Anthropology', 4),
  ('224007', 'ইউরোপীয় সামাজিক ইতিহাস ও সংস্কৃতি', 'European Social History and Culture', 4),
  ('234001', 'নৃবৈজ্ঞানিক তত্ত্ব-২', 'Anthropological Theory-II', 4),
  ('234003', 'রাজনৈতিক নৃবিজ্ঞান', 'Political Anthropology', 4),
  ('234005', 'কৃষক সমাজ', 'Peasant Society', 4),
  ('234007', 'ধর্ম ও নৃবিজ্ঞান', 'Religion and Anthropology', 4),
  ('234009', 'পরিবেশ নৃবিজ্ঞান', 'Environmental Anthropology', 4),
  ('234011', 'জেন্ডার ইস্যু', 'Gender Issues', 4),
  ('234013', 'নৃগোষ্ঠীগত পরিচয় ও জাতীয়তাবাদ', 'Ethnic Identity and Nationalism', 4),
  ('234015', 'এথনোগ্রাফিক গ্রন্থ পাঠ', 'Reading Ethnographic Texts', 4),
  ('244001', 'সমকালীন নৃবৈজ্ঞানিক তত্ত্ব', 'Contemporary Anthropological Theory', 4),
  ('244003', 'গবেষণা পদ্ধতি-২', 'Research Methods-II', 4),
  ('244005', 'উন্নয়নের নৃবিজ্ঞান', 'Anthropology of Development', 4),
  ('244007', 'চিকিৎসা নৃবিজ্ঞান', 'Medical Anthropology', 4),
  ('244009', 'নগর নৃবিজ্ঞান', 'Urban Anthropology', 4),
  ('244011', 'দক্ষিণ এশীয় সমাজ ও সংস্কৃতি', 'South Asian Society and Culture', 4),
  ('244013', 'ভাষা, সমাজ ও সংস্কৃতি', 'Language, Society and Culture', 4),
  ('244015', 'সামাজিক বৈষম্য', 'Social Inequality', 4),
  ('244017', 'নৃবিজ্ঞানের উদীয়মান বিষয়সমূহ', 'Emerging Issues in Anthropology', 4),
  ('244018', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('314001', 'নৃবিজ্ঞানে সমকালীন তাত্ত্বিক প্রবণতা', 'Contemporary Theoretical Trends in Anthropology', 4),
  ('314003', 'প্রয়োগিক নৃবিজ্ঞানের দৃষ্টিভঙ্গি', 'Perspective in Applied Anthropology', 4),
  ('314005', 'অভিবাসন ও ডায়াস্পোরা', 'Migration and Diaspora', 4),
  ('314007', 'পরিবেশ, সমাজ ও সংস্কৃতি', 'Environment, Society and Culture', 4),
  ('314009', 'আদিবাসী জ্ঞানব্যবস্থা', 'Indigenous Knowledge System', 4),
  ('314011', 'দৃশ্য নৃবিজ্ঞান', 'Visual Anthropology', 4),
  ('314013', 'দেহ ও প্রজনন স্বাস্থ্য', 'Body and Reproductive Health', 4),
  ('314015', 'প্রয়োগিক গবেষণা', 'Applied Research', 4),
  ('314017', 'নৃবিজ্ঞান ও জনস্বাস্থ্য', 'Anthropology and Public Health', 4),
  ('314019', 'বিশ্বায়ন', 'Globalization', 4),
  ('314020', 'টার্ম পেপার', 'Term Paper', 2),
  ('314022', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 44 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'anthropology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212209', 'anthropology', 'honours', 1, NULL, '2013-14', 'core'),
  ('214001', 'anthropology', 'honours', 1, NULL, '2013-14', 'core'),
  ('214003', 'anthropology', 'honours', 1, NULL, '2013-14', 'core'),
  ('214005', 'anthropology', 'honours', 1, NULL, '2013-14', 'core'),
  ('214007', 'anthropology', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'anthropology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'anthropology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'anthropology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222209', 'anthropology', 'honours', 2, NULL, '2013-14', 'core'),
  ('224001', 'anthropology', 'honours', 2, NULL, '2013-14', 'core'),
  ('224003', 'anthropology', 'honours', 2, NULL, '2013-14', 'core'),
  ('224005', 'anthropology', 'honours', 2, NULL, '2013-14', 'core'),
  ('224007', 'anthropology', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('234001', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234003', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234005', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234007', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234009', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234011', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234013', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  ('234015', 'anthropology', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('244001', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244003', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244005', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244007', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244009', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244011', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244013', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244015', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244017', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  ('244018', 'anthropology', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('314001', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314003', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314005', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314007', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314009', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('314011', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('314013', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('314015', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('314017', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('314019', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('314020', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314022', 'anthropology', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
