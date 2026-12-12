-- =============================================================================
-- proshnoarchive.com  |  0030_seed_physics_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : science (বিজ্ঞান অনুষদ / Science)
--   code         : 2701
--   slug         : physics
--   name_bn      : পদার্থবিজ্ঞান
--   name_en      : Physics
--   sort_order   : 24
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
--      prisma/migrations/0030_seed_physics_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0030_seed_physics_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 54 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212701', 'বলবিদ্যা', 'Mechanics', 3),
  ('212703', 'পদার্থের ধর্ম, তরঙ্গ ও দোলন', 'Properties of Matter, Waves & Oscillations', 3),
  ('212705', 'তাপ, তাপগতিবিদ্যা ও বিকিরণ', 'Heat, Thermodynamics and Radiation', 3),
  ('212706', 'পদার্থবিজ্ঞান ব্যবহারিক-১', 'Physics Practical-I', 3),
  ('212807', 'রসায়ন-১', 'Chemistry-I', 4),
  ('212808', 'রসায়ন-১ ব্যবহারিক', 'Chemistry-I Practical', 2),
  ('213607', 'পরিসংখ্যান পরিচিতি', 'Introduction to Statistics', 4),
  ('213608', 'পরিসংখ্যান ব্যবহারিক-১', 'Statistics Practical-I', 2),
  ('213709', 'গণিতের মূলনীতি', 'Fundamentals of Mathematics', 4),
  ('213711', 'ক্যালকুলাস-১', 'Calculus-I', 2),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222701', 'তড়িৎ ও চুম্বকত্ব', 'Electricity & Magnetism', 4),
  ('222703', 'জ্যামিতিক ও ভৌত আলোকবিজ্ঞান', 'Geometrical & Physical Optics', 4),
  ('222705', 'ধ্রুপদী বলবিদ্যা', 'Classical Mechanics', 4),
  ('222706', 'পদার্থবিজ্ঞান ব্যবহারিক-২', 'Physics Practical-II', 4),
  ('222807', 'সাধারণ রসায়ন-২', 'General Chemistry-II', 4),
  ('222809', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 2),
  ('223609', 'পরিসংখ্যানের পদ্ধতি', 'Methods of Statistics', 4),
  ('223610', 'পরিসংখ্যান ব্যবহারিক-২', 'Statistics Practical-II', 2),
  ('223707', 'ক্যালকুলাস-২', 'Calculus-II', 4),
  ('223708', 'ম্যাথ ল্যাব (ব্যবহারিক)', 'Math Lab (Practical)', 2),
  ('232701', 'পারমাণবিক ও আণবিক পদার্থবিজ্ঞান', 'Atomic & Molecular Physics', 4),
  ('232703', 'কোয়ান্টাম বলবিদ্যা-১', 'Quantum Mechanics-I', 4),
  ('232705', 'কম্পিউটার ফান্ডামেন্টালস ও সংখ্যাভিত্তিক বিশ্লেষণ', 'Computer Fundamentals and Numerical Analysis', 4),
  ('232707', 'ইলেকট্রনিক্স-১', 'Electronics-I', 4),
  ('232709', 'নিউক্লিয়ার ফিজিক্স-১', 'Nuclear Physics-I', 4),
  ('232711', 'কঠিন অবস্থার পদার্থবিজ্ঞান-১', 'Solid State Physics-I', 4),
  ('232713', 'গাণিতিক পদার্থবিজ্ঞান', 'Mathematical Physics', 4),
  ('232714', 'পদার্থবিজ্ঞান ব্যবহারিক-৩', 'Physics Practical-III', 4),
  ('242701', 'নিউক্লিয়ার ফিজিক্স-২', 'Nuclear Physics-II', 4),
  ('242703', 'কঠিন অবস্থার পদার্থবিজ্ঞান-২', 'Solid State Physics-II', 4),
  ('242705', 'কোয়ান্টাম বলবিদ্যা-২', 'Quantum Mechanics-II', 4),
  ('242707', 'ইলেকট্রনিক্স-২', 'Electronics-II', 4),
  ('242709', 'ধ্রুপদী ইলেকট্রোডায়নামিক্স', 'Classical Electrodynamics', 4),
  ('242711', 'পরিসংখ্যানিক বলবিদ্যা', 'Statistical Mechanics', 4),
  ('242713', 'কম্পিউটার অ্যাপ্লিকেশন ও প্রোগ্রামিং', 'Computer Application and Programming', 4),
  ('242715', 'আপেক্ষিকতা তত্ত্ব ও মহাবিশ্বতত্ত্ব', 'Theory of Relativity and Cosmology', 4),
  ('242716', 'পদার্থবিজ্ঞান ব্যবহারিক-৪', 'Physics Practical-IV', 4),
  ('242718', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('312701', 'নিউক্লিয়ার ফিজিক্স', 'Nuclear Physics', 4),
  ('312703', 'কঠিন অবস্থার পদার্থবিজ্ঞান', 'Solid State Physics', 4),
  ('312705', 'ইলেকট্রনিক্স', 'Electronics', 4),
  ('312707', 'স্বাস্থ্য পদার্থবিজ্ঞান', 'Health Physics', 4),
  ('312709', 'চিকিৎসা পদার্থবিজ্ঞান', 'Medical Physics', 4),
  ('312711', 'ভূপদার্থবিজ্ঞান', 'Geophysics', 4),
  ('312713', 'চুল্লি পদার্থবিজ্ঞান', 'Reactor Physics', 4),
  ('312715', 'সৌরশক্তি', 'Solar Energy', 4),
  ('312717', 'পদার্থ বিজ্ঞান (ম্যাটেরিয়াল সায়েন্স)', 'Material Science', 4),
  ('312719', 'আধুনিক ক্ষেত্র তত্ত্ব', 'Modern Field Theory', 4),
  ('312720', 'ব্যবহারিক', 'Practical', 6),
  ('312722', 'মৌখিক পরীক্ষা (ব্যবহারিক)', 'Viva-Voce (Practical)', 2),
  ('312724', 'থিসিস', 'Thesis', 6),
  ('312726', 'মৌখিক পরীক্ষা (থিসিস)', 'Viva Voce (Thesis)', 2)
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
  ('211501', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212701', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212703', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212705', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212706', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  ('212807', 'physics', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212808', 'physics', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213607', 'physics', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213608', 'physics', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213709', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  ('213711', 'physics', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222701', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222703', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222705', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222706', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  ('222807', 'physics', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222809', 'physics', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223609', 'physics', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223610', 'physics', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223707', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  ('223708', 'physics', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('232701', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232703', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232705', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232707', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232709', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232711', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232713', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  ('232714', 'physics', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('242701', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242703', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242705', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242707', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242709', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242711', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242713', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242715', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242716', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  ('242718', 'physics', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('312701', 'physics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312703', 'physics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312705', 'physics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312707', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312709', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312711', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312713', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312715', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312717', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312719', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312720', 'physics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312722', 'physics', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312724', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312726', 'physics', 'masters-final', 1, NULL, '2013-14', 'optional')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
