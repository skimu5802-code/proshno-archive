-- =============================================================================
-- proshnoarchive.com  |  0032_seed_statistics_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : science (বিজ্ঞান অনুষদ / Science)
--   code         : 3601
--   slug         : statistics
--   name_bn      : পরিসংখ্যান
--   name_en      : Statistics
--   sort_order   : 26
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
--      prisma/migrations/0032_seed_statistics_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0032_seed_statistics_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 54 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212209', 'অর্থনীতির মূলনীতি', 'Principles of Economics', 4),
  ('212211', 'বাংলাদেশের কৃষি অর্থনীতি', 'Bangladesh Agricultural Economics', 2),
  ('213601', 'পরিসংখ্যান পরিচিতি (প্রারম্ভিক)', 'Introductory Statistics', 4),
  ('213603', 'প্রারম্ভিক সম্ভাবনা ও সংখ্যাভিত্তিক গণিত', 'Introductory Probability & Numerical Mathematics', 4),
  ('213604', 'ল্যাব ১: বর্ণনামূলক পরিসংখ্যান', 'Lab 1: Descriptive Statistics', 2),
  ('213606', 'ল্যাব ২: সংখ্যাভিত্তিক গণিত', 'Lab 2: Numerical Mathematics', 2),
  ('213709', 'গণিতের মূলনীতি', 'Fundamentals of Mathematics', 4),
  ('213711', 'ক্যালকুলাস-১', 'Calculus-I', 2),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222211', 'অর্থ, ব্যাংকিং ও রাজস্ব', 'Money, Banking and Public Finance', 4),
  ('222213', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 2),
  ('223601', 'সম্ভাবনা বণ্টন', 'Probability Distribution', 4),
  ('223603', 'নমুনায়ন কৌশল', 'Sampling Technique', 4),
  ('223605', 'রৈখিক বীজগণিত', 'Linear Algebra', 4),
  ('223606', 'ল্যাব ৩: সম্ভাবনা বণ্টন ও নমুনায়ন কৌশল', 'Lab-3: Probability Distribution and Sampling Technique', 2),
  ('223608', 'ল্যাব ৪: রৈখিক বীজগণিত', 'Lab-4: Linear algebra', 2),
  ('223707', 'ক্যালকুলাস-২', 'Calculus-II', 4),
  ('223708', 'ম্যাথ ল্যাব (ব্যবহারিক)', 'Math Lab (Practical)', 2),
  ('233601', 'নমুনা বণ্টন', 'Sampling Distribution', 4),
  ('233603', 'পরিসংখ্যানিক অনুমান', 'Statistical Inference', 4),
  ('233605', 'নির্ভরণ বিশ্লেষণ', 'Regression Analysis', 4),
  ('233607', 'পরীক্ষণ নকশা', 'Design of Experiments', 4),
  ('233609', 'প্রয়োগিক পরিসংখ্যান', 'Applied Statistics', 4),
  ('233611', 'কম্পিউটার ও এসপিএসএস পরিচিতি', 'Introduction to computer and SPSS', 4),
  ('233612', 'ল্যাব ৫: পরিসংখ্যানিক অনুমান', 'Lab 5: Statistical Inference', 2),
  ('233614', 'ল্যাব ৬: নির্ভরণ বিশ্লেষণ', 'Lab 6: Regression Analysis', 2),
  ('233616', 'ল্যাব ৭: পরীক্ষণ নকশা', 'Lab 7: Design of Experiments', 2),
  ('233618', 'ল্যাব ৮: প্রয়োগিক পরিসংখ্যান', 'Lab 8: Applied Statistics', 2),
  ('243601', 'বহুচলক বিশ্লেষণ', 'Multivariate Analysis', 4),
  ('243603', 'উচ্চতর নমুনায়ন কৌশল', 'Advance Sampling Technique', 4),
  ('243605', 'জনমিতি', 'Demography', 4),
  ('243607', 'কম্পিউটার প্রোগ্রামিং (ফোরট্রান ও আর)', 'Computer Programming (FORTRAN & R)', 4),
  ('243609', 'স্টোকাস্টিক প্রক্রিয়া', 'Stochastic Process', 4),
  ('243611', 'অর্থমিতি', 'Econometrics', 4),
  ('243613', 'অপারেশনাল রিসার্চ ও গবেষণা পদ্ধতি', 'Operational Research and Research Methodology', 4),
  ('243615', 'মহামারিবিদ্যা ও জীবপরিসংখ্যান', 'Epidemiology & Biostatistics', 4),
  ('243616', 'ল্যাব ৯: বহুচলক বিশ্লেষণ', 'Lab: 9 Multivariate Analysis', 2),
  ('243618', 'ল্যাব ১০: উচ্চতর নমুনায়ন কৌশল', 'Lab: 10 Advance Sampling Technique', 2),
  ('243620', 'ল্যাব ১১: অর্থমিতি', 'Lab: 11 Econometrics', 2),
  ('243622', 'ল্যাব ১২: অপারেশনাল রিসার্চ ও জনমিতি', 'Lab: 12 Operational Research & Demography', 2),
  ('243624', 'ল্যাব ১৩: মহামারিবিদ্যা ও জীবপরিসংখ্যান', 'Lab: 13 Epidemiology & Biostatistics', 2),
  ('243626', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('313601', 'প্রয়োগিক বহুচলক বিশ্লেষণ', 'Applied Multivariate Analysis', 4),
  ('313603', 'উচ্চতর অনুমান তত্ত্ব', 'Advance Theory of Inference', 4),
  ('313605', 'পরীক্ষণ নকশা ও বিশ্লেষণ', 'Design and Analysis of Experiments', 4),
  ('313607', 'নমুনায়ন পদ্ধতি ও গবেষণা পদ্ধতি', 'Sampling Methods & Research Methodology', 4),
  ('313609', 'অর্থমিতি', 'Econometrics', 4),
  ('313611', 'পরিসংখ্যানিক মান নিয়ন্ত্রণ ও অপারেশনস রিসার্চ', 'Statistical Quality Control and Operations Research', 4),
  ('313613', 'জনমিতি ও জনসংখ্যা অধ্যয়ন', 'Demography & Population Studies', 4),
  ('313615', 'স্টোকাস্টিক প্রক্রিয়া', 'Stochastic Process', 4),
  ('313617', 'জীবপরিসংখ্যান', 'Bio-statistics', 4),
  ('313618', 'ব্যবহারিক', 'Practical', 6),
  ('313620', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 54 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212209', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212211', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213601', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213603', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213604', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213606', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213709', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213711', 'statistics', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222211', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222213', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223601', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223603', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223605', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223606', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223608', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223707', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223708', 'statistics', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('233601', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233603', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233605', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233607', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233609', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233611', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233612', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233614', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233616', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233618', 'statistics', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243601', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243603', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243605', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243607', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243609', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243611', 'statistics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('243613', 'statistics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('243615', 'statistics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('243616', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243618', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243620', 'statistics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('243622', 'statistics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('243624', 'statistics', 'honours', 4, NULL, '2013-14', 'optional'),
  ('243626', 'statistics', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313601', 'statistics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313603', 'statistics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313605', 'statistics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313607', 'statistics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313609', 'statistics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313611', 'statistics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313613', 'statistics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313615', 'statistics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313617', 'statistics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313618', 'statistics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313620', 'statistics', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
