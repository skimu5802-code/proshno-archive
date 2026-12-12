-- =============================================================================
-- proshnoarchive.com  |  0031_seed_chemistry_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : science (বিজ্ঞান অনুষদ / Science)
--   code         : 2801
--   slug         : chemistry
--   name_bn      : রসায়ন
--   name_en      : Chemistry
--   sort_order   : 25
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
--      prisma/migrations/0031_seed_chemistry_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0031_seed_chemistry_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 49 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212707', 'পদার্থবিজ্ঞান-১ (বলবিদ্যা, পদার্থের ধর্ম, তরঙ্গ ও আলোকবিজ্ঞান)', 'Physics-I (Mechanics, Properties of Matter, Waves & Optics)', 4),
  ('212709', 'পদার্থবিজ্ঞান-২ (তাপ, তাপগতিবিদ্যা ও বিকিরণ)', 'Physics-II (Heat, Thermodynamics and Radiation)', 2),
  ('212801', 'ভৌত রসায়ন-১', 'Physical Chemistry-I', 3),
  ('212803', 'জৈব রসায়নের মৌলিক বিষয়সমূহ', 'Fundamentals of Organic Chemistry', 3),
  ('212805', 'অজৈব রসায়নের মৌলিক বিষয়সমূহ', 'Fundamentals of Inorganic Chemistry', 3),
  ('212806', 'রসায়ন ব্যবহারিক: গুণগত অজৈব বিশ্লেষণ, অজৈব প্রস্তুতি ও প্রাথমিক ক্রিস্টাল রসায়ন', 'Chemistry Practical: Qualitative inorganic analysis, inorganic preparations and elementary crystal chemistry', 3),
  ('213709', 'গণিতের মূলনীতি', 'Fundamentals of Mathematics', 4),
  ('213711', 'ক্যালকুলাস-১', 'Calculus-I', 2),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222707', 'পদার্থবিজ্ঞান-৩ (তড়িৎ ও আধুনিক পদার্থবিজ্ঞান)', 'Physics-III (Electricity and Modern Physics)', 4),
  ('222708', 'পদার্থবিজ্ঞান-৪ (ব্যবহারিক)', 'Physics-IV (Physics Practical)', 2),
  ('222801', 'ভৌত রসায়ন-২', 'Physical Chemistry-II', 4),
  ('222803', 'জৈব রসায়ন', 'Organic Chemistry', 4),
  ('222805', 'প্রতিনিধিত্বকারী মৌলসমূহের রসায়ন', 'Chemistry of the Representative Elements', 4),
  ('222806', 'পরিমাণগত অজৈব বিশ্লেষণ (ব্যবহারিক)', 'Quantitative Inorganic Analysis (Practical)', 4),
  ('223707', 'ক্যালকুলাস-২', 'Calculus-II', 4),
  ('223708', 'ম্যাথ ল্যাব (ব্যবহারিক)', 'Math Lab (Practical)', 2),
  ('232801', 'ভৌত রসায়ন-৩', 'Physical Chemistry-III', 4),
  ('232803', 'স্টেরিওকেমিস্ট্রি', 'Stereochemistry', 4),
  ('232805', 'পারমাণবিক গঠন ও রাসায়নিক বন্ধনের উচ্চতর ধারণা', 'Advanced Concepts of Atomic Structure and Chemical Bonding', 4),
  ('232807', 'সমন্বয় রসায়ন ও অর্গানোমেটালিক রসায়ন', 'Coordination Chemistry and Organometallic Chemistry', 4),
  ('232809', 'বিশ্লেষণী রসায়নের মৌলিক বিষয়সমূহ', 'Fundamentals of Analytical Chemistry', 4),
  ('232811', 'শিল্প রসায়ন', 'Industrial Chemistry', 4),
  ('232813', 'কৃষি রসায়ন', 'Agricultural Chemistry', 4),
  ('232814', 'ভৌত রসায়ন ব্যবহারিক', 'Physical Chemistry Practical', 2),
  ('232816', 'জৈব রসায়ন ব্যবহারিক (শনাক্তকরণ ও প্রস্তুতি)', 'Organic Chemistry Practical (Detection & Preparation)', 2),
  ('242801', 'ভৌত রসায়ন-৪', 'Physical Chemistry-IV', 4),
  ('242803', 'জৈব রসায়নের নির্বাচিত বিষয়সমূহ', 'Selected Topics in Organic Chemistry', 4),
  ('242805', 'অজৈব রসায়নের নির্বাচিত বিষয়সমূহ', 'Selected Topics in Inorganic Chemistry', 4),
  ('242807', 'নিউক্লিয়ার রসায়ন', 'Nuclear Chemistry', 4),
  ('242809', 'জৈব পলিমার', 'Organic Polymers', 4),
  ('242811', 'বিক্রিয়া কৌশল', 'Reaction Mechanism', 4),
  ('242813', 'পৃথকীকরণ কৌশল', 'Separation Techniques', 4),
  ('242815', 'রাসায়নিক স্পেকট্রোস্কোপি', 'Chemical Spectroscopy', 4),
  ('242816', 'ব্যবহারিক রসায়ন (জৈব)', 'Practical Chemistry (Organic)', 2),
  ('242818', 'ব্যবহারিক রসায়ন (শিল্প)', 'Practical Chemistry (Industrial)', 2),
  ('242820', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('312801', 'ভৌত রসায়নের বিশেষ বিষয়সমূহ', 'Special Topics in Physical Chemistry', 4),
  ('312803', 'জৈব সংশ্লেষণ ও বিক্রিয়া কৌশল', 'Organic Synthesis and Reaction Mechanism', 4),
  ('312805', 'উচ্চতর সমন্বয় রসায়ন ও গ্রুপ থিওরি', 'Advanced Co-ordination Chemistry and Group Theory', 4),
  ('312807', 'অজৈব পলিমার ও ম্যাক্রোমলিকিউল', 'Inorganic Polymers and Macromolecules', 4),
  ('312809', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 4),
  ('312811', 'স্পেকট্রোস্কোপি ও এর প্রয়োগ', 'Spectroscopy and Its Application', 4),
  ('312813', 'খাদ্য রসায়ন', 'Food Chemistry', 4),
  ('312814', 'ব্যবহারিক', 'Practical', 6),
  ('312816', 'মৌখিক পরীক্ষা (কোর্স)', 'Viva-Voce (Course)', 2),
  ('312818', 'থিসিস', 'Thesis', 8),
  ('312820', 'মৌখিক পরীক্ষা (থিসিস)', 'Viva-Voce (Thesis)', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 49 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('212707', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('212709', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('212801', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('212803', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('212805', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('212806', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('213709', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  ('213711', 'chemistry', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('222707', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('222708', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('222801', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('222803', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('222805', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('222806', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('223707', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  ('223708', 'chemistry', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('232801', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232803', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232805', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232807', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232809', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232811', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232813', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232814', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  ('232816', 'chemistry', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('242801', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242803', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242805', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242807', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242809', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242811', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242813', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242815', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242816', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242818', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  ('242820', 'chemistry', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('312801', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312803', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312805', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312807', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312809', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312811', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312813', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312814', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312816', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312818', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312820', 'chemistry', 'masters-final', 1, NULL, '2013-14', 'optional')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
