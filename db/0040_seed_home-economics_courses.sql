-- =============================================================================
-- proshnoarchive.com  |  0040_seed_home-economics_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 3501
--   slug         : home-economics
--   name_bn      : গার্হস্থ্য অর্থনীতি
--   name_en      : Home Economics
--   sort_order   : 35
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
--      prisma/migrations/0040_seed_home-economics_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0040_seed_home-economics_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 45 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('213501', 'গৃহ ব্যবস্থাপনার দর্শন ও উদ্দেশ্য', 'Philosophy and Purpose of Home Management', 3),
  ('213503', 'মাতৃ-শিশু স্বাস্থ্য ও শৈশবকালীন শিক্ষা', 'Maternal - Child Health and Early childhood Education', 3),
  ('213505', 'ফলিত শিল্পকলা ও বস্ত্র', 'Applied Art and Textile', 3),
  ('213506', 'গার্হস্থ্য অর্থনীতি ব্যবহারিক', 'Home Economics Practical', 3),
  ('213507', 'মানব শারীরতত্ত্ব পরিচিতি', 'Introduction to Human Physiology', 4),
  ('213508', 'মানব শারীরতত্ত্ব ব্যবহারিক', 'Introduction to Human Physiology Practical', 2),
  ('213509', 'প্রাথমিক জীবরসায়ন', 'Elementary Biochemistry', 4),
  ('213510', 'প্রাথমিক জীবরসায়ন ব্যবহারিক', 'Elementary Biochemistry Practical', 2),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('223409', 'মৌলিক পুষ্টি এবং খাদ্য নিরাপত্তা ও নিরাপদ খাদ্য', 'Basic Nutrition and Food Security, Safety', 4),
  ('223410', 'ব্যবহারিক', 'Practical', 4),
  ('223501', 'গৃহায়ন ও অভ্যন্তরীণ সজ্জা', 'Housing and Interior Decoration', 4),
  ('223503', 'পারিবারিক পোশাকের মূলনীতি', 'Principles of Family Clothing', 4),
  ('223505', 'গৃহস্থালি পদার্থবিজ্ঞান', 'Household Physics', 4),
  ('223506', 'গৃহস্থালি পদার্থবিজ্ঞান (ব্যবহারিক)', 'Household Physics (Practical)', 2),
  ('223507', 'বিকাশমূলক মনোবিজ্ঞান', 'Developmental Psychology', 4),
  ('223508', 'বিকাশমূলক মনোবিজ্ঞান (ব্যবহারিক)', 'Developmental Psychology (Practical)', 2),
  ('233501', 'খাদ্য তালিকা ব্যবস্থাপনা', 'Meal Management', 4),
  ('233503', 'শিশুর আচরণ ও নির্দেশনা', 'Child Behaviour and Guidance', 4),
  ('233505', 'বাংলাদেশের ইতিহাস, শিল্প ও সংস্কৃতি', 'History Art Culture of Bangladesh', 4),
  ('233507', 'বস্ত্র নকশা ও বয়ন', 'Textile Design and Weaving', 4),
  ('233509', 'মানব পুষ্টি ও ডায়েটেটিক্স', 'Human Nutrition and Dietetics', 4),
  ('233511', 'পরিবেশ, বাস্তুবিদ্যা ও গৃহস্থালি সরঞ্জাম', 'Environment, Ecology and Household Equipments', 4),
  ('233513', 'বাংলাদেশে পরিবার ও শিশু কল্যাণ', 'Family and Child Welfare in Bangladesh', 4),
  ('233514', 'ব্যবহারিক', 'Practical', 4),
  ('243501', 'খাদ্য বিজ্ঞান ও প্রযুক্তি', 'Food Science and Technology', 4),
  ('243503', 'পরিবারে কাউন্সেলিং', 'Counselling in Family', 4),
  ('243505', 'পারিবারিক সম্পদ ব্যবস্থাপনা', 'Family Resource Management', 4),
  ('243507', 'বস্ত্র উৎপাদন ও বিপণন', 'Textile Manufacturing and Merchandising', 4),
  ('243509', 'কমিউনিটি পুষ্টি ও জনস্বাস্থ্য', 'Community Nutrition and Public Health', 4),
  ('243511', 'বিশেষ চাহিদাসম্পন্ন শিশু', 'The Child with Special Needs', 4),
  ('243513', 'শিল্প ও কারুকলা: নারীদের আয়বর্ধক উৎস', 'Art and Craft: Income Generating Sources for Women', 4),
  ('243515', 'গার্হস্থ্য অর্থনীতি শিক্ষা', 'Home Economics Education', 4),
  ('243516', 'ব্যবহারিক', 'Practical', 4),
  ('243518', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('313501', 'ক্লিনিক্যাল ও থেরাপিউটিক পুষ্টি', 'Clinical and Therapeutic Nutrition', 4),
  ('313503', 'উন্নত জীবনযাপনের জন্য উপযুক্ত প্রযুক্তি', 'Appropriate Technology for Better Living', 4),
  ('313505', 'শিশু বিকাশের তত্ত্বসমূহ', 'Theories of Child Development', 4),
  ('313507', 'পোশাক নির্মাণ ও ফ্যাশন বিপণন', 'Clothing Construction and Fashion Marketing', 4),
  ('313509', 'সৃজনশীল শিল্পকলা ও নকশার মর্মকথা', 'Creative Art and Essence of Design', 4),
  ('313511', 'গবেষণা পদ্ধতি', 'Research Methodology', 4),
  ('313513', 'পুষ্টি সমস্যা ও মহামারিবিদ্যা', 'Nutritional Problem and Epidemiology', 4),
  ('313514', 'ব্যবহারিক', 'Practical', 6),
  ('313516', 'মৌখিক পরীক্ষা', 'Viva-voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 45 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213501', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213503', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213505', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213506', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213507', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213508', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213509', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213510', 'home-economics', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223409', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223410', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223501', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223503', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223505', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223506', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223507', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223508', 'home-economics', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('233501', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233503', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233505', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233507', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233509', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233511', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233513', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  ('233514', 'home-economics', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243501', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243503', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243505', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243507', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243509', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243511', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243513', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243515', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243516', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  ('243518', 'home-economics', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313501', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313503', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313505', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313507', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313509', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313511', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313513', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313514', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313516', 'home-economics', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
