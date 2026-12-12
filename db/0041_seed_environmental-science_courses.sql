-- =============================================================================
-- proshnoarchive.com  |  0041_seed_environmental-science_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 4401
--   slug         : environmental-science
--   name_bn      : পরিবেশ বিজ্ঞান
--   name_en      : Environmental Science
--   sort_order   : 36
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
--      prisma/migrations/0041_seed_environmental-science_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0041_seed_environmental-science_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 42 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('214401', 'পরিবেশ বিজ্ঞান পরিচিতি', 'Introduction to Environmental Science', 4),
  ('214403', 'রসায়নের মৌলিক বিষয়সমূহ', 'Fundamental of Chemistry', 4),
  ('214405', 'ভূবিজ্ঞানের মৌলিক বিষয়সমূহ', 'Fundamental of Earth Sciences', 4),
  ('214407', 'জীববিজ্ঞানের মৌলিক বিষয়সমূহ', 'Fundamental of Biological Sciences', 4),
  ('214409', 'পরিবেশ বিজ্ঞানের জন্য গণিত ও পরিসংখ্যান', 'Mathematics and Statistics for Environmental Sciences', 4),
  ('214410', 'পরিবেশ বিজ্ঞানের ল্যাবরেটরি ও ফিল্ড ওয়ার্ক', 'Laboratory and Field work on Environmental Sciences', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('224401', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 4),
  ('224403', 'পরিবেশগত ভূবিজ্ঞান ও মৃত্তিকাবিজ্ঞান', 'Environmental Earth Sciences and Soil Sciences', 4),
  ('224405', 'পরিবেশ জীববিজ্ঞান', 'Environmental Biology', 4),
  ('224407', 'অর্থনীতি ও পরিবেশ অর্থনীতি', 'Economics and Environmental Economics', 4),
  ('224409', 'আবহবিজ্ঞান ও জলবায়ু প্রক্রিয়া', 'Meteorology and Climate Process', 4),
  ('224411', 'তথ্য প্রযুক্তি', 'Information Technology', 4),
  ('224412', 'পরিবেশ বিজ্ঞানের ল্যাবরেটরি ও ফিল্ড ওয়ার্ক', 'Laboratory and Field work on Environmental Sciences', 4),
  ('234401', 'সমন্বিত উপকূলীয় অঞ্চল ও প্লাবনভূমি ব্যবস্থাপনা', 'Integrated Coastal Zone and Floodplain Managements', 4),
  ('234403', 'বাস্তুবিদ্যা ও জীববৈচিত্র্য', 'Ecology and Biodiversity', 4),
  ('234405', 'পরিবেশগত ও সামাজিক প্রভাব মূল্যায়ন (ইআইএ ও এসআইএ)', 'Environmental and Social Impact Assessment (EIA and SIA)', 4),
  ('234407', 'পরিবেশগত বিষবিদ্যা', 'Environmental Toxicology', 4),
  ('234409', 'রিমোট সেন্সিং ও জিআইএস', 'Remote Sensing and GIS', 4),
  ('234411', 'বঙ্গীয় অববাহিকার ভূগোল ও ভূতত্ত্ব', 'Geography and Geology of the Bengal Basin', 4),
  ('234413', 'জলবিজ্ঞান ও পানি সম্পদ', 'Hydrology and Water Resources', 4),
  ('234414', 'পরিবেশ বিজ্ঞানের ল্যাবরেটরি ও ফিল্ড ওয়ার্ক', 'Laboratory and Field work on Environmental Sciences', 4),
  ('244401', 'গবেষণা পদ্ধতি', 'Research Methodology', 4),
  ('244403', 'জলবায়ু পরিবর্তন', 'Climate Change', 4),
  ('244405', 'পরিবেশগত ঝুঁকি ও দুর্যোগ ব্যবস্থাপনা', 'Environmental Hazards and Disaster Managements', 4),
  ('244407', 'বাংলাদেশে পানি সম্পদ ব্যবস্থাপনা', 'Water Resources Management in Bangladesh', 4),
  ('244409', 'বর্জ্য ব্যবস্থাপনা', 'Waste Management', 4),
  ('244411', 'পরিবেশ আইন, প্রটোকল ও নৈতিকতা', 'Environmental Laws, Protocols and Ethics', 4),
  ('244413', 'পরিবেশ বিশ্লেষণে যান্ত্রিক কৌশল', 'Instrumental Techniques in Environmental Analysis', 4),
  ('244415', 'জ্বালানি, পরিবেশ ও টেকসই উন্নয়ন: বাংলাদেশ প্রেক্ষাপট', 'Energy, Environment and Sustainable Development: Bangladesh Perspective', 4),
  ('244417', 'কৃষি ও পরিবেশ', 'Agriculture and Environment', 4),
  ('244418', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('314401', 'পরিবেশ বিজ্ঞানের ধারণাসমূহ', 'Concepts of Environmental Sciences', 4),
  ('314403', 'জলবায়ু পরিবর্তন: প্রভাব, অভিযোজন ও প্রশমন', 'Climate Change: Impacts, Adaptation and Mitigation', 4),
  ('314405', 'প্রাকৃতিক সম্পদ ব্যবস্থাপনা', 'Natural Resources Management', 4),
  ('314407', 'শিল্প বর্জ্য পরিশোধন', 'Industrial Waste Treatment', 4),
  ('314409', 'বাংলাদেশের বাস্তুতন্ত্রের টেকসইতা', 'Ecosystem Sustainability of Bangladesh', 4),
  ('314411', 'বাংলাদেশে দুর্যোগ ব্যবস্থাপনা', 'Disaster Management in Bangladesh', 4),
  ('314413', 'সমন্বিত পরিবেশগত মূল্যায়ন (আইইএ)', 'Integrated Environmental Assessment (IEA)', 4),
  ('314414', 'ব্যবহারিক ও প্রকল্প কাজ', 'Practical and Project work', 6),
  ('314416', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 42 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('214401', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('214403', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('214405', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('214407', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('214409', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  ('214410', 'environmental-science', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224401', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224403', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224405', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224407', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224409', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224411', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  ('224412', 'environmental-science', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('234401', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234403', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234405', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234407', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234409', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234411', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234413', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  ('234414', 'environmental-science', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('244401', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244403', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244405', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244407', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244409', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244411', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244413', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244415', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244417', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  ('244418', 'environmental-science', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('314401', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314403', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314405', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314407', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314409', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314411', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314413', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314414', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('314416', 'environmental-science', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
