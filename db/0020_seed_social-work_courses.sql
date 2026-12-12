-- =============================================================================
-- proshnoarchive.com  |  0020_seed_social-work_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : social-science (সমাজবিজ্ঞান অনুষদ / Social Science)
--   code         : 2101
--   slug         : social-work
--   name_bn      : সমাজকর্ম
--   name_en      : Social Work
--   sort_order   : 14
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
--      prisma/migrations/0020_seed_social-work_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0020_seed_social-work_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 40 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212101', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('212103', 'বাংলাদেশ অধ্যয়ন: ইতিহাস, সংস্কৃতি ও ঐতিহ্য', 'Bangladesh Studies: History, Culture And Heritage', 4),
  ('212105', 'সমাজকর্মের ইতিহাস ও দর্শন', 'History and Philosophy of Social Work', 4),
  ('212107', 'মানব মনোবিজ্ঞান ও সমাজকর্ম', 'Human Psychology and Social Work', 4),
  ('212109', 'অর্থনীতি ও উন্নয়ন', 'Economics and Development', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222101', 'মানব জীববিজ্ঞান: বৃদ্ধি ও বিকাশ', 'Human Biology: Growth and Development', 4),
  ('222103', 'সামাজিক নীতি ও পরিকল্পনা', 'Social Policy and Planning', 4),
  ('222105', 'সামাজিক সমস্যা বিশ্লেষণ', 'Social Problems Analysis', 4),
  ('222107', 'নৃবিজ্ঞান পরিচিতি', 'Introduction to Anthropology', 4),
  ('222109', 'কম্পিউটার ও তথ্য প্রযুক্তি', 'Computer and Information Technology', 4),
  ('222111', 'সমাজবিজ্ঞান পরিচিতি', 'Introduction to Sociology', 4),
  ('222113', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('232101', 'সমাজকর্ম পদ্ধতি: কেইসওয়ার্ক ও গ্রুপওয়ার্ক', 'Social Work Methods: Case work and Group work', 4),
  ('232103', 'সমাজকর্ম অনুশীলনে তত্ত্বসমূহ', 'Theories in Social Work Practice', 4),
  ('232105', 'বাংলাদেশে স্বেচ্ছাসেবা ও এনজিও', 'Voluntarism and NGOs in Bangladesh', 4),
  ('232107', 'দরিদ্রদের সাথে কাজ: নীতি ও অনুশীলন', 'Working with the Poor: Policy and Practice', 4),
  ('232109', 'প্রকল্প পরিকল্পনা ও ব্যবস্থাপনা', 'Project Planning and Management', 4),
  ('232111', 'জনসংখ্যা ইস্যু, নীতি পরিকল্পনা ও সেবা', 'Population Issues, Policy Planning and Services', 4),
  ('232113', 'মানবাধিকার, সামাজিক ন্যায়বিচার ও সমাজকর্ম', 'Human Rights, Social Justice and Social Work', 4),
  ('232115', 'অপরাধ ও সমাজ', 'Crime and Society', 4),
  ('242101', 'পল্লী ও নগর সমষ্টি উন্নয়ন', 'Rural and Urban Community Development', 4),
  ('242103', 'জলবায়ু পরিবর্তন: বিষয়সমূহ ও দুর্যোগ ব্যবস্থাপনা', 'Climate Change: Issues and Disaster Management', 4),
  ('242105', 'মানবসম্পদ ব্যবস্থাপনা', 'Human Resource Management', 4),
  ('242107', 'সামাজিক গবেষণা ও পরিসংখ্যান', 'Social Research and Statistics', 4),
  ('242109', 'বাংলাদেশের সমাজসেবা', 'Social Services in Bangladesh', 4),
  ('242111', 'সমাজকর্ম ও বিশ্বায়ন', 'Social Work and Globalization', 4),
  ('242113', 'জনস্বাস্থ্য ও সমাজকর্ম', 'Public Health and Social Work', 4),
  ('242115', 'সামাজিক কার্যক্রম, সামাজিক আইন ও সমাজকর্ম', 'Social Action, Social Legislation and Social Work', 4),
  ('242117', 'ফিল্ডওয়ার্ক শিক্ষা', 'Field Work Education', 4),
  ('242118', 'ফিল্ড প্র্যাকটিকাম ও মৌখিক পরীক্ষা', 'Field Practicum+Viva-voce', 4),
  ('312101', 'সমাজ প্রশাসন', 'Social Administration', 4),
  ('312103', 'উচ্চতর সামাজিক গবেষণা ও পরিসংখ্যান', 'Advanced Social Research and Statistics', 4),
  ('312105', 'শিল্প সম্পর্ক ও শ্রম আইন', 'Industrial Relations and Labour Laws', 4),
  ('312107', 'সংশোধন ও সংশোধনমূলক সেবা', 'Correction and Correctional Services', 4),
  ('312109', 'নারী ও পারিবারিক কল্যাণ', 'Women and Family Welfare', 4),
  ('312111', 'শিশু, যুব ও বয়স্ক ব্যক্তিদের কল্যাণ', 'Welfare for the Child Youth and Older Persons', 4),
  ('312113', 'সমাজকর্মে নির্দেশনা ও কাউন্সেলিং', 'Guidance and Counseling in Social Work', 4),
  ('312114', 'ফিল্ড প্র্যাকটিকাম ও মৌখিক পরীক্ষা', 'Field Practicum & Viva-Voce', 4)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 40 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'social-work', 'honours', 1, NULL, '2013-14', 'core'),
  ('212101', 'social-work', 'honours', 1, NULL, '2013-14', 'core'),
  ('212103', 'social-work', 'honours', 1, NULL, '2013-14', 'core'),
  ('212105', 'social-work', 'honours', 1, NULL, '2013-14', 'core'),
  ('212107', 'social-work', 'honours', 1, NULL, '2013-14', 'core'),
  ('212109', 'social-work', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'social-work', 'honours', 2, NULL, '2013-14', 'core'),
  ('222101', 'social-work', 'honours', 2, NULL, '2013-14', 'core'),
  ('222103', 'social-work', 'honours', 2, NULL, '2013-14', 'core'),
  ('222105', 'social-work', 'honours', 2, NULL, '2013-14', 'core'),
  ('222107', 'social-work', 'honours', 2, NULL, '2013-14', 'core'),
  ('222109', 'social-work', 'honours', 2, NULL, '2013-14', 'core'),
  ('222111', 'social-work', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222113', 'social-work', 'honours', 2, NULL, '2013-14', 'optional'),
  -- honours / year 3
  ('232101', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232103', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232105', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232107', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232109', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232111', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232113', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  ('232115', 'social-work', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('242101', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242103', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242105', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242107', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242109', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242111', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242113', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242115', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242117', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  ('242118', 'social-work', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('312101', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312103', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312105', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312107', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312109', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312111', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312113', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312114', 'social-work', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
