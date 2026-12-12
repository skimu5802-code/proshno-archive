-- =============================================================================
-- proshnoarchive.com  |  0035_seed_botany_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 3001
--   slug         : botany
--   name_bn      : উদ্ভিদবিজ্ঞান
--   name_en      : Botany
--   sort_order   : 30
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
--      prisma/migrations/0035_seed_botany_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0035_seed_botany_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 53 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212807', 'রসায়ন-১', 'Chemistry-I', 4),
  ('212808', 'রসায়ন-১ ব্যবহারিক', 'Chemistry-I Practical', 2),
  ('213001', 'অণুজীববিজ্ঞান', 'Microbiology', 3),
  ('213003', 'মাইকোলজি', 'Mycology', 3),
  ('213005', 'ফাইকোলজি', 'Phycology', 3),
  ('213006', 'ব্যবহারিক-১', 'Practical-I', 3),
  ('213105', 'প্রাণিবিদ্যা-১', 'Zoology-I', 4),
  ('213106', 'প্রাণিবিদ্যা-১ ব্যবহারিক', 'Zoology-I Practical', 2),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222807', 'সাধারণ রসায়ন-২', 'General Chemistry-II', 4),
  ('222809', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 2),
  ('223001', 'উচ্চতর ক্রিপ্টোগ্যাম', 'Higher Cryptogams', 4),
  ('223003', 'গুপ্তবীজী উদ্ভিদের শ্রেণিবিন্যাস', 'Taxonomy of Angiosperms', 4),
  ('223005', 'উদ্ভিদ অ্যানাটমি ও ভ্রূণতত্ত্ব', 'Plant Anatomy and Embryology', 4),
  ('223006', 'ব্যবহারিক-২', 'Practical-II', 4),
  ('223107', 'প্রাণিবিদ্যা-২', 'Zoology-II', 4),
  ('223108', 'প্রাণিবিদ্যা-২ ব্যবহারিক', 'Zoology Practical-II', 2),
  ('233001', 'নগ্নবীজী উদ্ভিদ, প্যালিওবোটানি ও প্যালিনোলজি', 'Gymnosperm, Paleobotany and Palynology', 4),
  ('233003', 'উদ্ভিদ শারীরতত্ত্ব ও উদ্ভিদ পুষ্টি', 'Plant Physiology and Plant Nutrition', 4),
  ('233005', 'উদ্ভিদ জীবরসায়ন', 'Plant Biochemistry', 4),
  ('233007', 'বাস্তুবিজ্ঞান ও পরিবেশ বিজ্ঞান', 'Ecology and Environmental Science', 4),
  ('233009', 'উদ্ভিদ রোগতত্ত্ব', 'Plant Pathology', 4),
  ('233011', 'কোষতত্ত্ব ও সাইটোজেনেটিক্স', 'Cytology and Cytogenetics', 4),
  ('233013', 'জিনতত্ত্ব', 'Genetics', 4),
  ('233014', 'ব্যবহারিক-৩', 'Practical-III', 4),
  ('243001', 'কৃষিবিদ্যা ও উদ্যানবিদ্যা', 'Agronomy and Horticulture', 4),
  ('243003', 'অর্থনৈতিক উদ্ভিদবিজ্ঞান, জাতিউদ্ভিদবিদ্যা ও ফার্মাকোগনসি', 'Economic Botany, Ethnobotany and Pharmacognosy', 4),
  ('243005', 'লিমনোলজি ও জলজ চাষ', 'Limnology and Aquaculture', 4),
  ('243007', 'জীববৈচিত্র্য ও বিবর্তন', 'Biodiversity and Evolution', 4),
  ('243009', 'উদ্ভিদ প্রজনন', 'Plant Breeding', 4),
  ('243011', 'আণবিক জীববিজ্ঞান ও বায়োইনফরমেটিক্স', 'Molecular Biology and Bioinformatics', 4),
  ('243013', 'জীবপরিসংখ্যান ও গবেষণা পদ্ধতি', 'Biostatistics and Research Methodology', 4),
  ('243015', 'বায়োটেকনোলজি ও জেনেটিক ইঞ্জিনিয়ারিং', 'Biotechnology and Genetic Engineering', 4),
  ('243016', 'ব্যবহারিক পেপার-৪', 'Practical Paper-IV', 4),
  ('243018', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('313001', 'গুপ্তবীজী উদ্ভিদের শ্রেণিবিন্যাস', 'Taxonomy of Angiosperms', 4),
  ('313003', 'উচ্চতর উদ্ভিদ শারীরতত্ত্ব', 'Advanced Plant Physiology', 4),
  ('313005', 'উদ্ভিদ বাস্তুবিজ্ঞান ও পরিবেশ', 'Plant Ecology and Environment', 4),
  ('313007', 'আণবিক জিনতত্ত্ব', 'Molecular Genetics', 4),
  ('313009', 'অণুজীববিজ্ঞান ও মাইক্রোবিয়াল বায়োটেকনোলজি', 'Microbiology and Microbial Biotechnology', 4),
  ('313011', 'প্রয়োগিক মাইকোলজি', 'Applied Mycology', 4),
  ('313013', 'উচ্চতর ফাইকোলজি', 'Advanced Phycology', 4),
  ('313015', 'উচ্চতর ক্রিপ্টোগ্যাম', 'Higher Cryptogams', 4),
  ('313017', 'হাইড্রোবায়োলজি ও লিমনোলজি', 'Hydrobiology and Limnology', 4),
  ('313019', 'উদ্ভিদ রোগতত্ত্ব ও ফসল সুরক্ষা', 'Plant Pathology and Crop Protection', 4),
  ('313021', 'সাইটোজেনেটিক্স', 'Cytogenetics', 4),
  ('313023', 'উদ্ভিদ প্রজনন ও বায়োমেট্রি', 'Plant Breeding and Biometry', 4),
  ('313025', 'উদ্ভিদ বায়োটেকনোলজি', 'Plant Biotechnology', 4),
  ('313027', 'ঔষধি উদ্ভিদ ও হার্বাল ঔষধ', 'Medicinal Plants and Herbal Medicines', 4),
  ('313028', 'ব্যবহারিক', 'Practical', 6),
  ('313030', 'থিসিস', 'Thesis', 6),
  ('313032', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 53 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('212807', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('212808', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('213001', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('213003', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('213005', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('213006', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('213105', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  ('213106', 'botany', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('222807', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('222809', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('223001', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('223003', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('223005', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('223006', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('223107', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  ('223108', 'botany', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('233001', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233003', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233005', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233007', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233009', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233011', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233013', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  ('233014', 'botany', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243001', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243003', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243005', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243007', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243009', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243011', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243013', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243015', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243016', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  ('243018', 'botany', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313001', 'botany', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313003', 'botany', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313005', 'botany', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313007', 'botany', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313009', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313011', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313013', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313015', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313017', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313019', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313021', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313023', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313025', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313027', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313028', 'botany', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313030', 'botany', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313032', 'botany', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
