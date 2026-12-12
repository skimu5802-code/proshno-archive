-- =============================================================================
-- proshnoarchive.com  |  0038_seed_soil-science_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 3301
--   slug         : soil-science
--   name_bn      : মৃত্তিকাবিজ্ঞান
--   name_en      : Soil Science
--   sort_order   : 33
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
--      prisma/migrations/0038_seed_soil-science_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0038_seed_soil-science_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 44 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212807', 'রসায়ন-১', 'Chemistry-I', 4),
  ('212808', 'রসায়ন-১ ব্যবহারিক', 'Chemistry-I Practical', 2),
  ('213007', 'উদ্ভিদবিজ্ঞান-১', 'Botany-I', 4),
  ('213008', 'উদ্ভিদবিজ্ঞান-১ ব্যবহারিক', 'Botany-I Practical', 2),
  ('213301', 'প্রারম্ভিক মৃত্তিকা-১', 'Introductory Soils-I', 4),
  ('213303', 'প্রারম্ভিক মৃত্তিকা-২', 'Introductory Soils-II', 4),
  ('213304', 'মৃত্তিকাবিজ্ঞান ব্যবহারিক', 'Soil Science Practical', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222807', 'সাধারণ রসায়ন-২', 'General Chemistry-II', 4),
  ('222809', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 2),
  ('223007', 'উদ্ভিদবিজ্ঞান-২', 'Botany-II', 4),
  ('223008', 'উদ্ভিদবিজ্ঞান-২ ব্যবহারিক', 'Botany Practical-II', 2),
  ('223301', 'মৃত্তিকা পদার্থবিজ্ঞান-১', 'Soil Physics-I', 4),
  ('223303', 'সাধারণ অণুজীববিজ্ঞান', 'General Microbiology', 4),
  ('223305', 'মৃত্তিকা খনিজবিদ্যা ও কলয়েড', 'Soil Mineralogy and Colloids', 4),
  ('223306', 'মৃত্তিকাবিজ্ঞান ব্যবহারিক', 'Soil Science Practical', 4),
  ('233301', 'মৃত্তিকা উৎপত্তিবিদ্যা (পেডোলজি)', 'Pedology', 4),
  ('233303', 'মৃত্তিকা পদার্থবিজ্ঞান-২', 'Soil Physics-II', 4),
  ('233305', 'মৃত্তিকা রসায়ন', 'Soil Chemistry', 4),
  ('233307', 'মৃত্তিকা অণুজীববিজ্ঞান', 'Soil Microbiology', 4),
  ('233309', 'মৃত্তিকার উর্বরতা ও উদ্ভিদ পুষ্টি', 'Soil Fertility and Plant Nutrition', 4),
  ('233311', 'পরিবেশ দূষণ ও বর্জ্য ব্যবস্থাপনা', 'Environmental Pollutions and Waste Management', 4),
  ('233313', 'মৃত্তিকা ও উদ্ভিদ জীবরসায়ন', 'Soil and Plant Biochemistry', 4),
  ('233314', 'ব্যবহারিক', 'Practical', 4),
  ('243301', 'মৃত্তিকা জরিপ ও ভূমি মূল্যায়ন', 'Soil Survey and Land Evaluation', 4),
  ('243303', 'মৃত্তিকা সংরক্ষণ ও মৃত্তিকা ব্যবস্থাপনা', 'Soil Conservation and Soil Management', 4),
  ('243305', 'মৃত্তিকা শ্রেণিবিন্যাস ও বাংলাদেশের মৃত্তিকা', 'Soil classification and Soils of Bangladesh', 4),
  ('243307', 'সেচ ও নিষ্কাশন', 'Irrigation and Drainage', 4),
  ('243309', 'মৃত্তিকা বাস্তুবিদ্যা', 'Soil Ecology', 4),
  ('243311', 'শস্যবিজ্ঞানের মূলনীতি', 'Principles of Agronomy', 4),
  ('243313', 'সার ও কৃষি পরিসংখ্যান', 'Fertilizers and Agricultural Statistics', 4),
  ('243315', 'বাংলাদেশের ফসল', 'Crops of Bangladesh', 4),
  ('243316', 'ব্যবহারিক', 'Practical', 4),
  ('243318', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('313301', 'বিশ্লেষণ কৌশল ও পরীক্ষণ নকশা', 'Analytical Techniques and Experimental Design', 4),
  ('313303', 'উচ্চতর মৃত্তিকা পদার্থবিজ্ঞান', 'Advanced Soil Physics', 4),
  ('313305', 'উচ্চতর মৃত্তিকা রসায়ন', 'Advanced Soil Chemistry', 4),
  ('313307', 'মৃত্তিকা শ্রেণিবিন্যাস ও বাংলাদেশের মৃত্তিকা', 'Soil Classification and Soils of Bangladesh', 4),
  ('313309', 'উপকূলীয় ও জলাভূমি মৃত্তিকা ব্যবস্থাপনা', 'Coastal and Wetland Soil Management', 4),
  ('313311', 'পরিবেশগত মান ও প্রভাব মূল্যায়ন', 'Environmental Quality and Impact Assessment', 4),
  ('313313', 'মৃত্তিকা কার্বন গতিবিদ্যা ও মৃত্তিকা প্রযুক্তি', 'Soil Carbon Dynamics and Soil Technology', 4),
  ('313314', 'ব্যবহারিক ও সেমিনার/প্রকল্প', 'Practical and Seminar/Project', 6),
  ('313316', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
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
  ('211501', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('212807', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('212808', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('213007', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('213008', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('213301', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('213303', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('213304', 'soil-science', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('222807', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('222809', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('223007', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('223008', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('223301', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('223303', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('223305', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('223306', 'soil-science', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('233301', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233303', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233305', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233307', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233309', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233311', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233313', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('233314', 'soil-science', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243301', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243303', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243305', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243307', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243309', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243311', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243313', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243315', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243316', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('243318', 'soil-science', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313301', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313303', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313305', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313307', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313309', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313311', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313313', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313314', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313316', 'soil-science', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
