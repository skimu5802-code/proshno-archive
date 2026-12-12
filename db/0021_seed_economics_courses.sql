-- =============================================================================
-- proshnoarchive.com  |  0021_seed_economics_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : social-science (সমাজবিজ্ঞান অনুষদ / Social Science)
--   code         : 2201
--   slug         : economics
--   name_bn      : অর্থনীতি
--   name_en      : Economics
--   sort_order   : 15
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
--      prisma/migrations/0021_seed_economics_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0021_seed_economics_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 46 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introductory Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('212201', 'মৌলিক ক্ষুদ্র অর্থনীতি', 'Basic Microeconomics', 4),
  ('212203', 'মৌলিক সমষ্টিক অর্থনীতি', 'Basic Macroeconomics', 4),
  ('212205', 'মৌলিক গণিত', 'Basic Mathematics', 4),
  ('212207', 'মৌলিক পরিসংখ্যান', 'Basic Statistics', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('221909', 'যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক সংগঠন ও রাজনৈতিক ব্যবস্থা', 'Political Organization and Political System of UK and USA', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222201', 'মধ্যবর্তী ক্ষুদ্র অর্থনীতি', 'Intermediate Microeconomics', 4),
  ('222203', 'গাণিতিক অর্থনীতি', 'Mathematical Economics', 4),
  ('222205', 'ব্যবসায় পরিচিতি (ইংরেজি/বাংলা)', 'Introduction to Business (In English/Bengali)', 4),
  ('222207', 'কম্পিউটার ও তথ্য প্রযুক্তি', 'Computer and Information Technology', 4),
  ('232201', 'মধ্যবর্তী সমষ্টিক অর্থনীতি', 'Intermediate Macroeconomics', 4),
  ('232203', 'অর্থনীতির জন্য পরিসংখ্যান', 'Statistics for Economics', 4),
  ('232205', 'বাংলাদেশের অর্থনীতি অধ্যয়ন', 'Studies on Bangladesh Economy', 4),
  ('232207', 'অর্থনীতির বিকাশ', 'Development of Economics', 4),
  ('232209', 'আন্তর্জাতিক অর্থনীতি-১', 'International Economics-I', 4),
  ('232211', 'রাজস্ব অর্থনীতি', 'Public Finance', 4),
  ('232213', 'নগর অর্থনীতি', 'Urban Economics', 4),
  ('232215', 'কৃষি ও গ্রামীণ অর্থনীতি', 'Agricultural and Rural Economics', 4),
  ('242201', 'মুদ্রা, ব্যাংকিং ও অর্থায়ন', 'Money, Banking and Finance', 4),
  ('242203', 'আন্তর্জাতিক অর্থনীতি-২', 'International Economics-II', 4),
  ('242205', 'গবেষণা পদ্ধতি', 'Research Methodology', 4),
  ('242207', 'শিল্প অর্থনীতি', 'Industrial Economics', 4),
  ('242209', 'পরিবেশ ও সম্পদ অর্থনীতি', 'Environmental and Resource Economics', 4),
  ('242211', 'জনসংখ্যা ও স্বাস্থ্য অর্থনীতি', 'Population and Health Economics', 4),
  ('242213', 'অর্থনৈতিক চিন্তাধারা', 'Economic Thought', 4),
  ('242215', 'অর্থমিতি', 'Econometrics', 4),
  ('242217', 'অর্থনৈতিক ব্যবস্থা ও উন্নয়নের ধরন', 'Economic Systems and Development Patterns', 4),
  ('242219', 'পরিকল্পনার অর্থনীতি', 'Economics of Planning', 4),
  ('242221', 'ইসলামী অর্থনীতি', 'Islamic Economics', 4),
  ('242222', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('312201', 'ক্ষুদ্র অর্থনীতি', 'Microeconomics', 4),
  ('312203', 'সমষ্টিক অর্থনীতি', 'Macroeconomics', 4),
  ('312205', 'উন্নয়ন অর্থনীতি', 'Development Economics', 4),
  ('312207', 'ব্যাংকিং প্রতিষ্ঠান ও নীতি', 'Banking Institutions and Policies', 4),
  ('312209', 'জনসংখ্যা অর্থনীতি', 'Population Economics', 4),
  ('312211', 'আন্তর্জাতিক অর্থনীতি', 'International Economics', 4),
  ('312213', 'গ্রামীণ অর্থনীতি', 'Rural Economics', 4),
  ('312215', 'শিল্প অর্থনীতি', 'Industrial Economics', 4),
  ('312217', 'শ্রম অর্থনীতি', 'Labor Economics', 4),
  ('312218', 'টার্ম পেপার', 'Term Paper', 2),
  ('312220', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 46 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'economics', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'economics', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212201', 'economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212203', 'economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212205', 'economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212207', 'economics', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('221909', 'economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'economics', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'economics', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222201', 'economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222203', 'economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222205', 'economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222207', 'economics', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('232201', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232203', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232205', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232207', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232209', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232211', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232213', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232215', 'economics', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('242201', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242203', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242205', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242207', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242209', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242211', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242213', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242215', 'economics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('242217', 'economics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('242219', 'economics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('242221', 'economics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('242222', 'economics', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('312201', 'economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312203', 'economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312205', 'economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312207', 'economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312209', 'economics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312211', 'economics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312213', 'economics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312215', 'economics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312217', 'economics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312218', 'economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312220', 'economics', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
