-- =============================================================================
-- proshnoarchive.com  |  0037_seed_geography-and-environmental-studies_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 3201
--   slug         : geography-and-environmental-studies
--   name_bn      : ভূগোল ও পরিবেশ
--   name_en      : Geography & Environmental Studies
--   sort_order   : 32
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
--      prisma/migrations/0037_seed_geography-and-environmental-studies_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0037_seed_geography-and-environmental-studies_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 75 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('211909', 'রাষ্ট্রবিজ্ঞান তত্ত্ব পরিচিতি', 'Introduction to Political Theory', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introductory Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('212209', 'অর্থনীতির মূলনীতি', 'Principles of Economics', 4),
  ('212807', 'রসায়ন-১', 'Chemistry-I', 4),
  ('212808', 'রসায়ন-১ ব্যবহারিক', 'Chemistry-I Practical', 2),
  ('213007', 'উদ্ভিদবিজ্ঞান-১', 'Botany-I', 4),
  ('213008', 'উদ্ভিদবিজ্ঞান-১ ব্যবহারিক', 'Botany-I Practical', 2),
  ('213105', 'প্রাণিবিদ্যা-১', 'Zoology-I', 4),
  ('213106', 'প্রাণিবিদ্যা-১ ব্যবহারিক', 'Zoology-I Practical', 2),
  ('213201', 'ভূগোল ও পরিবেশ পরিচিতি', 'Introduction to Geography and Environment', 3),
  ('213203', 'ভৌত ভূগোল পরিচিতি', 'Introduction to Physical Geography', 3),
  ('213205', 'মানব ভূগোল পরিচিতি', 'Introduction to Human Geography', 3),
  ('213206', 'ব্যবহারিক-১', 'Practical-I', 3),
  ('213607', 'পরিসংখ্যান পরিচিতি', 'Introduction to Statistics', 4),
  ('213608', 'পরিসংখ্যান ব্যবহারিক-১', 'Statistics Practical-I', 2),
  ('213709', 'গণিতের মূলনীতি', 'Fundamentals of Mathematics', 4),
  ('213711', 'ক্যালকুলাস-১', 'Calculus-I', 2),
  ('213905', 'মনোবিজ্ঞান পরিচিতি', 'Introduction to Psychology', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('221909', 'যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক সংগঠন ও রাজনৈতিক ব্যবস্থা', 'Political Organization and Political System of UK and USA', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('222807', 'সাধারণ রসায়ন-২', 'General Chemistry-II', 4),
  ('222809', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 2),
  ('223007', 'উদ্ভিদবিজ্ঞান-২', 'Botany-II', 4),
  ('223008', 'উদ্ভিদবিজ্ঞান-২ ব্যবহারিক', 'Botany Practical-II', 2),
  ('223107', 'প্রাণিবিদ্যা-২', 'Zoology-II', 4),
  ('223108', 'প্রাণিবিদ্যা-২ ব্যবহারিক', 'Zoology Practical-II', 2),
  ('223201', 'ভূমিরূপবিদ্যা', 'Geomorphology', 4),
  ('223203', 'জলবায়ুবিদ্যা', 'Climatology', 4),
  ('223205', 'অর্থনৈতিক ভূগোল', 'Economic Geography', 4),
  ('223206', 'ব্যবহারিক-২', 'Practical-II', 4),
  ('223609', 'পরিসংখ্যানের পদ্ধতি', 'Methods of Statistics', 4),
  ('223610', 'পরিসংখ্যান ব্যবহারিক-২', 'Statistics Practical-II', 2),
  ('223707', 'ক্যালকুলাস-২', 'Calculus-II', 4),
  ('223708', 'ম্যাথ ল্যাব (ব্যবহারিক)', 'Math Lab (Practical)', 2),
  ('233201', 'পরিবেশ ভূগোল', 'Environmental Geography', 4),
  ('233203', 'মৃত্তিকা ও জীবভূগোল', 'Soil and Biogeography', 4),
  ('233205', 'বাংলাদেশের ভূগোল', 'Geography of Bangladesh', 4),
  ('233207', 'বিশ্ব আঞ্চলিক ভূগোল', 'World Regional Geography', 4),
  ('233209', 'সাংস্কৃতিক ভূগোল', 'Cultural Geography', 4),
  ('233211', 'জনসংখ্যা ভূগোল', 'Population Geography', 4),
  ('233213', 'পরিমাণগত ভূগোল', 'Quantitative Geography', 4),
  ('233214', 'ব্যবহারিক-৩', 'Practical-III', 4),
  ('243201', 'ভৌগোলিক চিন্তাধারা ও ধারণা', 'Geographical Thoughts and Concepts', 4),
  ('243203', 'সমুদ্রবিজ্ঞান', 'Oceanography', 4),
  ('243205', 'দুর্যোগের ভূগোল', 'Geography of Disasters', 4),
  ('243207', 'রাজনৈতিক ভূগোল', 'Political Geography', 4),
  ('243209', 'কৃষি ভূগোল', 'Agricultural Geography', 4),
  ('243211', 'দক্ষিণ এশিয়ার ভূগোল', 'Geography of South Asia', 4),
  ('243213', 'নগর ভূগোল', 'Urban Geography', 4),
  ('243215', 'রিমোট সেন্সিং ও ভৌগোলিক তথ্য ব্যবস্থার মূলনীতি', 'Principles of Remote Sensing and Geographic Information System', 4),
  ('243216', 'ব্যবহারিক-৪', 'Practical-IV', 4),
  ('243218', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('313201', 'জলবিজ্ঞান ও নদী ভূমিরূপবিদ্যা', 'Hydrology and River Morphology', 4),
  ('313203', 'নগর ও আঞ্চলিক পরিকল্পনা', 'Urban and Regional Planning', 4),
  ('313205', 'দুর্যোগ ব্যবস্থাপনা', 'Disaster Management', 4),
  ('313207', 'বিশ্ব আঞ্চলিক ভূগোল', 'World Regional Geography', 4),
  ('313209', 'জলবায়ু পরিবর্তন: প্রশমন ও অভিযোজন', 'Climate Change-Mitigation and Adaptation', 4),
  ('313211', 'উপকূলীয় ও সামুদ্রিক অধ্যয়ন', 'Coastal and Marine Studies', 4),
  ('313213', 'চিকিৎসা ভূগোল', 'Medical Geography', 4),
  ('313215', 'পরিবহন ভূগোল', 'Transportation Geography', 4),
  ('313217', 'অভিবাসন ও শরণার্থী অধ্যয়ন', 'Migration and Refugee Studies', 4),
  ('313219', 'জেন্ডার, উন্নয়ন ও পরিবেশ', 'Gender, Development and Environment', 4),
  ('313221', 'কৃষি গতিবিদ্যা ও খাদ্য নিরাপত্তা', 'Agriculture Dynamics and Food Security', 4),
  ('313223', 'বসতি ও আবাসনের ভূগোল', 'Geography of Settlement and Housing', 4),
  ('313225', 'গ্রামীণ উন্নয়ন', 'Rural Development', 4),
  ('313226', 'গবেষণা প্রকল্প', 'Research Project', 2),
  ('313228', 'ব্যবহারিক', 'Practical', 4),
  ('313230', 'থিসিস', 'Thesis', 4),
  ('313232', 'থিসিস ডিফেন্স/থিসিস ভাইভা', 'Thesis Defense/Thesis Viva', 2),
  ('313234', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 75 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('211909', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212009', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212209', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212807', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212808', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213007', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213008', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213105', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213106', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213201', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('213203', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('213205', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('213206', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('213607', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213608', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213709', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213711', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213905', 'geography-and-environmental-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  -- honours / year 2
  ('221109', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('221909', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222009', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222209', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222807', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222809', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223007', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223008', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223107', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223108', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223201', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('223203', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('223205', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('223206', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('223609', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223610', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223707', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223708', 'geography-and-environmental-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  -- honours / year 3
  ('233201', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233203', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233205', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233207', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233209', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233211', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233213', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('233214', 'geography-and-environmental-studies', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243201', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243203', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243205', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243207', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243209', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243211', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243213', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243215', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243216', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('243218', 'geography-and-environmental-studies', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313201', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313203', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313205', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313207', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313209', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313211', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313213', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313215', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313217', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313219', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313221', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313223', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313225', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313226', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313228', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313230', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313232', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313234', 'geography-and-environmental-studies', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
