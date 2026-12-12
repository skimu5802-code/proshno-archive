-- =============================================================================
-- proshnoarchive.com  |  0034_seed_biochemistry-and-molecular-biology_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 2901
--   slug         : biochemistry-and-molecular-biology
--   name_bn      : প্রাণরসায়ন ও অণুপ্রাণ বিজ্ঞান
--   name_en      : Biochemistry and Molecular Biology
--   sort_order   : 29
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
--      prisma/migrations/0034_seed_biochemistry-and-molecular-biology_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0034_seed_biochemistry-and-molecular-biology_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 47 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212901', 'জৈবভৌত ও জৈবজৈব রসায়ন', 'Biophysical and Bioorganic Chemistry', 4),
  ('212903', 'প্রারম্ভিক জীবরসায়ন', 'Introductory Biochemistry', 4),
  ('212904', 'জীবরসায়ন ব্যবহারিক', 'Biochemistry Practical', 4),
  ('213007', 'উদ্ভিদবিজ্ঞান-১', 'Botany-I', 4),
  ('213008', 'উদ্ভিদবিজ্ঞান-১ ব্যবহারিক', 'Botany-I Practical', 2),
  ('213105', 'প্রাণিবিদ্যা-১', 'Zoology-I', 4),
  ('213106', 'প্রাণিবিদ্যা-১ ব্যবহারিক', 'Zoology-I Practical', 2),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222901', 'এনজাইম ও বায়োএনার্জেটিক্স', 'Enzymes & Bioenergetics', 4),
  ('222903', 'শর্করা বিপাক', 'Carbohydrates Metabolism', 2),
  ('222905', 'আণবিক জীববিজ্ঞান-১', 'Molecular Biology-I', 4),
  ('222907', 'কম্পিউটার ফান্ডামেন্টালস', 'Computer Fundamentals', 2),
  ('222908', 'জীবরসায়ন ব্যবহারিক', 'Biochemistry Practical', 4),
  ('223007', 'উদ্ভিদবিজ্ঞান-২', 'Botany-II', 4),
  ('223008', 'উদ্ভিদবিজ্ঞান-২ ব্যবহারিক', 'Botany Practical-II', 2),
  ('223107', 'প্রাণিবিদ্যা-২', 'Zoology-II', 4),
  ('223108', 'প্রাণিবিদ্যা-২ ব্যবহারিক', 'Zoology Practical-II', 2),
  ('232901', 'লিপিড ও নাইট্রোজেনযুক্ত যৌগের বিপাক', 'Metabolism of Lipids and Nitrogenous Compounds', 4),
  ('232903', 'আণবিক জীববিজ্ঞান-২', 'Molecular Biology-II', 4),
  ('232905', 'আণবিক জিনতত্ত্ব ও ক্লিনিক্যাল বায়োকেমিস্ট্রি', 'Molecular Genetics & Clinical Biochemistry', 4),
  ('232907', 'অণুজীববিজ্ঞান', 'Microbiology', 4),
  ('232909', 'মানব শারীরতত্ত্ব', 'Human Physiology', 4),
  ('232911', 'মানব পুষ্টি', 'Human Nutrition', 4),
  ('232913', 'এন্ডোক্রাইনোলজি', 'Endocrinology', 4),
  ('232914', 'ব্যবহারিক', 'Practical', 4),
  ('242901', 'কোষ জীববিজ্ঞান', 'Cell Biology', 4),
  ('242903', 'আণবিক জীববিজ্ঞান-৩', 'Molecular Biology-III', 4),
  ('242905', 'উদ্ভিদ জীবরসায়ন ও বায়োটেকনোলজি', 'Plant Biochemistry & Biotechnology', 4),
  ('242907', 'ইমিউনোলজি', 'Immunology', 4),
  ('242909', 'শিল্প বায়োটেকনোলজি', 'Industrial Biotechnology', 4),
  ('242911', 'ভাইরোলজি ও ক্যান্সার জীববিজ্ঞান', 'Virology & Cancer Biology', 4),
  ('242913', 'প্রাকৃতিক উপাদানের জীবরসায়ন', 'Biochemistry of Natural Products', 4),
  ('242915', 'জীবপরিসংখ্যান', 'Biostatistics', 4),
  ('242916', 'ব্যবহারিক', 'Practical', 4),
  ('242918', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('312901', 'উচ্চতর আণবিক জীববিজ্ঞান', 'Advanced Molecular Biology', 4),
  ('312903', 'জৈব রাসায়নিক, আণবিক ও ইমিউনো-ডায়াগনস্টিকস', 'Biochemical, Molecular & Immunodiagnostics', 4),
  ('312905', 'কৃষি ও পরিবেশ জীবরসায়ন', 'Agricultural & Environmental Biochemistry', 4),
  ('312907', 'ওষুধের জীবরসায়ন', 'Biochemistry of Drugs', 4),
  ('312909', 'উচ্চতর পুষ্টি ও পুষ্টি জীবরসায়ন', 'Advanced Nutrition & Nutritional Biochemistry', 4),
  ('312911', 'খাদ্য প্রক্রিয়াজাতকরণ, সংরক্ষণ ও বায়োটেকনোলজি', 'Food Processing, Preservation & Biotechnology', 4),
  ('312913', 'জৈব রাসায়নিক কৌশল ও গবেষণা পদ্ধতি', 'Biochemical Techniques & Research Methodology', 4),
  ('312914', 'ব্যবহারিক', 'Practical', 6),
  ('312916', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2),
  ('312918', 'থিসিস', 'Thesis', 6),
  ('312920', 'মৌখিক পরীক্ষা (থিসিস)', 'Viva-Voce (Thesis)', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 47 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212901', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212903', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212904', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213007', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213008', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213105', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213106', 'biochemistry-and-molecular-biology', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222901', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222903', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222905', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222907', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222908', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223007', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223008', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223107', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223108', 'biochemistry-and-molecular-biology', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('232901', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232903', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232905', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232907', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232909', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232911', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232913', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  ('232914', 'biochemistry-and-molecular-biology', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('242901', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242903', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242905', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242907', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242909', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242911', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242913', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242915', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242916', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  ('242918', 'biochemistry-and-molecular-biology', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('312901', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312903', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312905', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312907', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312909', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312911', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312913', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312914', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312916', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312918', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312920', 'biochemistry-and-molecular-biology', 'masters-final', 1, NULL, '2013-14', 'optional')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
