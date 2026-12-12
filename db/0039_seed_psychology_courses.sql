-- =============================================================================
-- proshnoarchive.com  |  0039_seed_psychology_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 3401
--   slug         : psychology
--   name_bn      : মনোবিজ্ঞান
--   name_en      : Psychology
--   sort_order   : 34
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
--      prisma/migrations/0039_seed_psychology_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0039_seed_psychology_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 57 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('211709', 'দর্শন পরিচিতি', 'Introduction to Philosophy', 4),
  ('211909', 'রাষ্ট্রবিজ্ঞান তত্ত্ব পরিচিতি', 'Introduction to Political Theory', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introductory Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('212209', 'অর্থনীতির মূলনীতি', 'Principles of Economics', 4),
  ('213105', 'প্রাণিবিদ্যা-১', 'Zoology-I', 4),
  ('213207', 'ভূগোল ও পরিবেশ পরিচিতি', 'Introduction to Geography and Environment', 4),
  ('213401', 'সাধারণ মনোবিজ্ঞান', 'General Psychology', 4),
  ('213403', 'পরীক্ষণ মনোবিজ্ঞান', 'Experimental Psychology', 4),
  ('213404', 'ব্যবহারিক: পরীক্ষণ', 'Practical: Experiment', 4),
  ('213607', 'পরিসংখ্যান পরিচিতি', 'Introduction to Statistics', 4),
  ('213709', 'গণিতের মূলনীতি', 'Fundamentals of Mathematics', 4),
  ('215021', 'কম্পিউটার পরিচিতি', 'Introduction to Computer', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('221709', 'বাংলাদেশের দর্শন', 'Bangladesh Philosophy', 4),
  ('221909', 'যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক সংগঠন ও রাজনৈতিক ব্যবস্থা', 'Political Organization and Political System of UK and USA', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('223401', 'বিকাশমূলক মনোবিজ্ঞান-১', 'Developmental Psychology-I', 4),
  ('223403', 'মনোবিজ্ঞানে পরিসংখ্যান-১', 'Statistics in Psychology-I', 4),
  ('223405', 'মনস্তাত্ত্বিক পরীক্ষণ', 'Psychological Testing', 4),
  ('223406', 'ব্যবহারিক পরীক্ষণ', 'Practical Experiment', 4),
  ('223609', 'পরিসংখ্যানের পদ্ধতি', 'Methods of Statistics', 4),
  ('223707', 'ক্যালকুলাস-২', 'Calculus-II', 4),
  ('225021', 'স্ট্রাকচার্ড প্রোগ্রামিং ভাষা', 'Structured Programming Language', 4),
  ('233401', 'মনোবিজ্ঞানের ইতিহাস', 'History of Psychology', 4),
  ('233403', 'বিকাশমূলক মনোবিজ্ঞান-২', 'Developmental Psychology-II', 4),
  ('233405', 'মনোবিজ্ঞানে পরিসংখ্যান-২', 'Statistics in Psychology-II', 4),
  ('233407', 'সামাজিক মনোবিজ্ঞান', 'Social Psychology', 4),
  ('233409', 'জৈব মনোবিজ্ঞান', 'Biopsychology', 4),
  ('233411', 'গবেষণা পদ্ধতি', 'Research Methodology', 4),
  ('233413', 'অস্বাভাবিক মনোবিজ্ঞান', 'Abnormal Psychology', 4),
  ('233414', 'ব্যবহারিক পরীক্ষা', 'Practical Test', 4),
  ('243401', 'প্রেষণার তত্ত্বসমূহ', 'Theories of Motivation', 4),
  ('243403', 'শিখনের তত্ত্বসমূহ', 'Theories of Learning', 4),
  ('243405', 'প্রত্যক্ষণের তত্ত্বসমূহ', 'Theories of Perception', 4),
  ('243407', 'ব্যক্তিত্বের তত্ত্বসমূহ', 'Theories of Personality', 4),
  ('243409', 'শিক্ষা মনোবিজ্ঞান', 'Educational Psychology', 4),
  ('243411', 'শিল্প-সাংগঠনিক মনোবিজ্ঞান', 'Industrial-Organizational Psychology', 4),
  ('243413', 'কাউন্সেলিং মনোবিজ্ঞান', 'Counseling Psychology', 4),
  ('243415', 'ক্লিনিক্যাল মনোবিজ্ঞান', 'Clinical Psychology', 4),
  ('243416', 'ব্যবহারিক গবেষণা প্রকল্প', 'Practical Research Project', 4),
  ('243418', 'মৌখিক পরীক্ষা', 'Viva voce', 4),
  ('313401', 'ইতিবাচক মনোবিজ্ঞান', 'Positive Psychology', 4),
  ('313403', 'পরিবেশ মনোবিজ্ঞান', 'Environmental Psychology', 4),
  ('313405', 'গুণগত ও পরিমাণগত গবেষণা পদ্ধতি', 'Qualitative and Quantitative Research Methods', 4),
  ('313407', 'স্বাস্থ্য মনোবিজ্ঞান', 'Health Psychology', 4),
  ('313409', 'স্কুল মনোবিজ্ঞানের মৌলিক বিষয়সমূহ', 'Fundamentals of School Psychology', 4),
  ('313411', 'মূল্যায়ন, প্রতিরোধ ও হস্তক্ষেপ', 'Assessment, Prevention & Intervention', 4),
  ('313413', 'কাউন্সেলিং, সহযোগিতা ও পরামর্শ', 'Counseling, Collaboration & Consultation', 4),
  ('313415', 'সাংগঠনিক আচরণ', 'Organizational Behavior', 4),
  ('313417', 'মানবসম্পদ উন্নয়ন ও ব্যবস্থাপনা', 'Human Resource Development & Management', 4),
  ('313419', 'হিউম্যান ফ্যাক্টরস ইঞ্জিনিয়ারিং', 'Human Factors Engineering', 4),
  ('313420', 'ব্যবহারিক', 'Practical', 6),
  ('313422', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 57 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'psychology', 'honours', 1, NULL, '2013-14', 'core'),
  ('211709', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212009', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212209', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213105', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213207', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213401', 'psychology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213403', 'psychology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213404', 'psychology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213607', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213709', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('215021', 'psychology', 'honours', 1, NULL, '2013-14', 'optional'),
  -- honours / year 2
  ('221109', 'psychology', 'honours', 2, NULL, '2013-14', 'core'),
  ('221709', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222009', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222209', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223401', 'psychology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223403', 'psychology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223405', 'psychology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223406', 'psychology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223609', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223707', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('225021', 'psychology', 'honours', 2, NULL, '2013-14', 'optional'),
  -- honours / year 3
  ('233401', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233403', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233405', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233407', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233409', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233411', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233413', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233414', 'psychology', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243401', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243403', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243405', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243407', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243409', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243411', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243413', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243415', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243416', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243418', 'psychology', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313401', 'psychology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313403', 'psychology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313405', 'psychology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313407', 'psychology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313409', 'psychology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313411', 'psychology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313413', 'psychology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313415', 'psychology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313417', 'psychology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313419', 'psychology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313420', 'psychology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313422', 'psychology', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
