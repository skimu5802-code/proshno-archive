-- =============================================================================
-- proshnoarchive.com  |  0018_seed_political-science_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : social-science (সমাজবিজ্ঞান অনুষদ / Social Science)
--   code         : 1901
--   slug         : political-science
--   name_bn      : রাষ্ট্রবিজ্ঞান
--   name_en      : Political Science
--   sort_order   : 12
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
--      prisma/migrations/0018_seed_political-science_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0018_seed_political-science_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 43 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('211901', 'রাজনৈতিক প্রতিষ্ঠান ও সংগঠন', 'Political Institutions and Organizations', 4),
  ('211903', 'পাশ্চাত্য রাজনৈতিক চিন্তাধারা', 'Western Political Thought', 4),
  ('211905', 'প্রধান বৈদেশিক সরকারসমূহ: যুক্তরাজ্য, যুক্তরাষ্ট্র ও ফ্রান্স', 'Major Foreign Governments: UK, USA & France', 4),
  ('211907', 'লোকপ্রশাসন পরিচিতি', 'Introduction to Public Administration', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introductory Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('212209', 'অর্থনীতির মূলনীতি', 'Principles of Economics', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('221901', 'ব্রিটিশ ভারতে রাজনৈতিক ও সাংবিধানিক বিকাশ (১৭৫৭–১৯৪৭)', 'Political and Constitutional Development in British India (1757 to 1947)', 4),
  ('221903', 'বাংলাদেশের রাজনৈতিক অর্থনীতি', 'Political Economy of Bangladesh', 4),
  ('221905', 'রাজনীতি ও উন্নয়নে নারী', 'Women in Politics and Development', 4),
  ('221907', 'প্রাচ্য রাজনৈতিক চিন্তাধারা', 'Oriental Political Thought', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('231901', 'বাংলাদেশের রাজনৈতিক ও সাংবিধানিক বিকাশ (১৯৭১ থেকে আজ পর্যন্ত)', 'Political and Constitutional Development in Bangladesh (1971 to date)', 4),
  ('231903', 'আন্তর্জাতিক রাজনীতির মূলনীতি', 'Fundamentals of International Politics', 4),
  ('231905', 'দক্ষিণ এশিয়ার সরকার ও রাজনীতি: ভারত, পাকিস্তান, নেপাল ও শ্রীলঙ্কা', 'Government and Politics in South Asia: India, Pakistan, Nepal and SriLanka', 4),
  ('231907', 'রাজনীতি অধ্যয়নের দৃষ্টিভঙ্গিসমূহ', 'Approaches to the Study of Politics', 4),
  ('231909', 'শান্তি ও সংঘাত অধ্যয়ন পরিচিতি', 'Introduction to Peace and Conflict Studies', 4),
  ('231911', 'বাংলাদেশের লোকপ্রশাসন', 'Public Administration in Bangladesh', 4),
  ('231913', 'গবেষণা পদ্ধতি ও পরিসংখ্যান', 'Research Methodology and Statistics', 4),
  ('231915', 'রাজনৈতিক সমাজবিজ্ঞান', 'Political Sociology', 4),
  ('241901', 'রাজনৈতিক তত্ত্ব: পরিবর্তন ও ধারাবাহিকতা', 'Political Theories: Changes and Continuities', 4),
  ('241903', 'বাংলাদেশের স্থানীয় সরকার ও পল্লী উন্নয়ন', 'Local Government and Rural Development in Bangladesh', 4),
  ('241905', 'জননীতি পরিচিতি', 'Introduction to Public Policy', 4),
  ('241907', 'পূর্ব এশিয়ার সরকার ও রাজনীতি: চীন, জাপান ও দক্ষিণ কোরিয়া', 'Government and Politics in East Asia: China, Japan and South Korea', 4),
  ('241909', 'পরিবেশ ও উন্নয়ন', 'Environment and Development', 4),
  ('241911', 'বাংলাদেশের পররাষ্ট্র সম্পর্ক', 'Foreign Relations of Bangladesh', 4),
  ('241913', 'বাংলাদেশের আইন প্রণয়ন প্রক্রিয়া', 'Legislative Process in Bangladesh', 4),
  ('241915', 'বিশ্বায়ন, আঞ্চলিকতাবাদ ও আন্তর্জাতিক আর্থিক প্রতিষ্ঠান', 'Globalization, Regionalism and International Financial Institutions', 4),
  ('241917', 'আধুনিক রাজনৈতিক চিন্তাধারা', 'Modern Political Thought', 4),
  ('241918', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('311901', 'সাম্প্রতিক রাজনৈতিক চিন্তাধারা', 'Recent Political Thought', 4),
  ('311903', 'সামাজিক পরিবর্তন ও রাজনৈতিক উন্নয়ন', 'Social Change and Political Development', 4),
  ('311905', 'বাংলাদেশের রাজনীতি: বিষয় ও প্রবণতা', 'Bangladesh Politics: Issues and Trends', 4),
  ('311907', 'সুশাসনের সমস্যা', 'Problems of Governance', 4),
  ('311909', 'নিরাপত্তা অধ্যয়ন', 'Security Studies', 4),
  ('311911', 'বাংলাদেশের দলীয় রাজনীতি', 'Party Politics in Bangladesh', 4),
  ('311913', 'ভূ-রাজনীতি ও বাংলাদেশ', 'Geopolitics and Bangladesh', 4),
  ('311914', 'টার্ম পেপার', 'Term Paper', 2),
  ('311916', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 43 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'political-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('211901', 'political-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('211903', 'political-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('211905', 'political-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('211907', 'political-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'political-science', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'political-science', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212209', 'political-science', 'honours', 1, NULL, '2013-14', 'optional'),
  -- honours / year 2
  ('221109', 'political-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('221901', 'political-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('221903', 'political-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('221905', 'political-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('221907', 'political-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'political-science', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'political-science', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222209', 'political-science', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('231901', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231903', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231905', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231907', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231909', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231911', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231913', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('231915', 'political-science', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('241901', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241903', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241905', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241907', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241909', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241911', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241913', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241915', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241917', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('241918', 'political-science', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('311901', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311903', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311905', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311907', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311909', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311911', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311913', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311914', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311916', 'political-science', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
