-- =============================================================================
-- proshnoarchive.com  |  0019_seed_sociology_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : social-science (সমাজবিজ্ঞান অনুষদ / Social Science)
--   code         : 2001
--   slug         : sociology
--   name_bn      : সমাজবিজ্ঞান
--   name_en      : Sociology
--   sort_order   : 13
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
--      prisma/migrations/0019_seed_sociology_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0019_seed_sociology_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 41 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('211909', 'রাষ্ট্রবিজ্ঞান তত্ত্ব পরিচিতি', 'Introduction to Political Theory', 4),
  ('212001', 'সমাজবিজ্ঞান পরিচিতি (প্রারম্ভিক)', 'Introductory Sociology', 4),
  ('212003', 'সামাজিক ইতিহাস ও বিশ্বসভ্যতা', 'Social History & World Civilization', 4),
  ('212005', 'রাজনৈতিক সমাজবিজ্ঞান', 'Political Sociology', 4),
  ('212007', 'সামাজিক সমস্যা', 'Social Problems', 4),
  ('212209', 'অর্থনীতির মূলনীতি', 'Principles of Economics', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('221909', 'যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক সংগঠন ও রাজনৈতিক ব্যবস্থা', 'Political Organization and Political System of UK and USA', 4),
  ('222001', 'নৃবিজ্ঞান পরিচিতি (প্রারম্ভিক)', 'Introductory Anthropology', 4),
  ('222003', 'ধ্রুপদী সামাজিক চিন্তাধারা', 'Classical Social Thought', 4),
  ('222005', 'সামাজিক পরিসংখ্যান', 'Social Statistics', 4),
  ('222007', 'গবেষণা পদ্ধতি', 'Research Methodology', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('232001', 'ধ্রুপদী সমাজবিজ্ঞান তত্ত্ব', 'Classical Sociological Theory', 4),
  ('232003', 'গ্রামীণ সমাজবিজ্ঞান', 'Rural Sociology', 4),
  ('232005', 'ধর্মের সমাজবিজ্ঞান', 'Sociology of Religion', 4),
  ('232007', 'সামাজিক বৈষম্য', 'Social Inequality', 4),
  ('232009', 'সমাজ ও সমষ্টি', 'Societies and Communities', 4),
  ('232011', 'বাংলাদেশের সমাজকাঠামো', 'Social Structure of Bangladesh', 4),
  ('232013', 'নগর সমাজবিজ্ঞান', 'Urban Sociology', 4),
  ('232015', 'সামাজিক মনোবিজ্ঞান', 'Social Psychology', 4),
  ('242001', 'জেন্ডার, সমাজ ও উন্নয়ন', 'Gender, Society and Development', 4),
  ('242003', 'উন্নয়নের সমাজবিজ্ঞান', 'Sociology of Development', 4),
  ('242005', 'সামাজিক জনমিতি', 'Social Demography', 4),
  ('242007', 'পরিবেশের সমাজবিজ্ঞান', 'Sociology of Environment', 4),
  ('242009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('242011', 'সামাজিক পরিবর্তন', 'Social Change', 4),
  ('242013', 'বিচ্যুতি ও অপরাধ', 'Deviance and Crime', 4),
  ('242015', 'শিল্প সমাজবিজ্ঞান', 'Industrial Sociology', 4),
  ('242017', 'কৃষক সমাজ', 'Peasant Society', 4),
  ('242018', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('312001', 'সমকালীন সমাজবিজ্ঞান তত্ত্ব', 'Contemporary Sociological Theory', 4),
  ('312003', 'মার্কসীয় সমাজবিজ্ঞান', 'Marxist Sociology', 4),
  ('312005', 'উন্নয়ন ও অনুন্নয়নের সমাজবিজ্ঞান', 'Sociology of Development and Underdevelopment', 4),
  ('312007', 'সংখ্যালঘুদের সমাজবিজ্ঞান', 'Sociology of Minorities', 4),
  ('312009', 'জনসংখ্যা, রাজনীতি ও উন্নয়ন', 'Population, Politics and Development', 4),
  ('312011', 'দারিদ্র্যের সমাজবিজ্ঞান', 'Sociology of Poverty', 4),
  ('312013', 'তুলনামূলক সমাজকাঠামো', 'Comparative Social Structure', 4),
  ('312014', 'টার্ম পেপার', 'Term Paper', 2),
  ('312016', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 41 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'sociology', 'honours', 1, NULL, '2013-14', 'core'),
  ('211909', 'sociology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212001', 'sociology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212003', 'sociology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212005', 'sociology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212007', 'sociology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212209', 'sociology', 'honours', 1, NULL, '2013-14', 'optional'),
  -- honours / year 2
  ('221109', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  ('221909', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222001', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222003', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222005', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222007', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222209', 'sociology', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('232001', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232003', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232005', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232007', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232009', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232011', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232013', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232015', 'sociology', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('242001', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242003', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242005', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242007', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242009', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242011', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242013', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242015', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242017', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242018', 'sociology', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('312001', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312003', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312005', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312007', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312009', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312011', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312013', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312014', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312016', 'sociology', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
