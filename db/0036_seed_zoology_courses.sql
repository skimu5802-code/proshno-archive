-- =============================================================================
-- proshnoarchive.com  |  0036_seed_zoology_courses.sql  |  PostgreSQL 16+
-- =============================================================================
-- DEPARTMENT INFORMATION (from db/seed/36_departments.csv — do not edit here;
-- source of truth is db/0003_seed_departments.sql):
--   faculty_slug : life-earth-science (জীব ও ভূ-বিজ্ঞান অনুষদ / Life & Earth Science)
--   code         : 3101
--   slug         : zoology
--   name_bn      : প্রাণিবিদ্যা
--   name_en      : Zoology
--   sort_order   : 31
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
--      prisma/migrations/0036_seed_zoology_courses/migration.sql,
--      then run: psql $env:DATABASE_URL -f db/0036_seed_zoology_courses.sql
--      The file is idempotent (safe to re-run).
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
-- Source: National University syllabus (effective session 2013-14), 70 courses.
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211501', 'বাংলাদেশের স্বাধীনতা সংগ্রামের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('212807', 'রসায়ন-১', 'Chemistry-I', 4),
  ('212808', 'রসায়ন-১ ব্যবহারিক', 'Chemistry-I Practical', 2),
  ('212905', 'জীবরসায়ন-১', 'Biochemistry-I', 4),
  ('212906', 'জীবরসায়ন-১ ব্যবহারিক', 'Biochemistry-I Practical', 2),
  ('213007', 'উদ্ভিদবিজ্ঞান-১', 'Botany-I', 4),
  ('213008', 'উদ্ভিদবিজ্ঞান-১ ব্যবহারিক', 'Botany-I Practical', 2),
  ('213101', 'প্রাণিবিদ্যা পরিচিতি', 'Introduction to Zoology', 4),
  ('213103', 'প্রাণিবৈচিত্র্য-১: প্রোটোজোয়া ও অমেরুদণ্ডী প্রাণী', 'Animal diversity-1: Protozoa and Non-chordates', 4),
  ('213104', 'প্রাণিবিদ্যা ব্যবহারিক-১', 'Zoology Practical-I', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('222807', 'সাধারণ রসায়ন-২', 'General Chemistry-II', 4),
  ('222809', 'পরিবেশ রসায়ন', 'Environmental Chemistry', 2),
  ('222909', 'জীবরসায়ন-২', 'Biochemistry-II', 4),
  ('222910', 'জীবরসায়ন ব্যবহারিক-২', 'Biochemistry Practical-II', 2),
  ('223007', 'উদ্ভিদবিজ্ঞান-২', 'Botany-II', 4),
  ('223008', 'উদ্ভিদবিজ্ঞান-২ ব্যবহারিক', 'Botany Practical-II', 2),
  ('223101', 'প্রাণিবৈচিত্র্য-২: নিম্ন কর্ডেট ও কর্ডেট', 'Animal Diversity-II: Lower chordates and Chordates', 4),
  ('223103', 'তুলনামূলক শারীরস্থান: প্রোটোজোয়া, অমেরুদণ্ডী ও মেরুদণ্ডী প্রাণী', 'Comparative Anatomy: Protozoa, Non-chordates and Chordates', 4),
  ('223105', 'পরিবেশ জীববিজ্ঞান', 'Environmental Biology', 4),
  ('223106', 'প্রাণিবিদ্যা ব্যবহারিক-২', 'Zoology Practical-II', 4),
  ('233101', 'বিবর্তন, প্যালিওন্টোলজি ও প্রাণিভূগোল', 'Evolution, Palaeontology and Zoogeography', 4),
  ('233103', 'বাস্তুবিদ্যা', 'Ecology', 4),
  ('233105', 'জিনতত্ত্ব ও প্রাণী প্রজনন', 'Genetics and Animal Breeding', 4),
  ('233107', 'বিকাশীয় জীববিজ্ঞান ও ইথোলজি', 'Developmental Biology and Ethology', 4),
  ('233109', 'মানব শারীরতত্ত্ব', 'Human Physiology', 4),
  ('233111', 'সিস্টেমেটিক্স, জনমিতি ও পরিবার পরিকল্পনা', 'Systematics, Demography and Family Planning', 4),
  ('233113', 'কোষ ও আণবিক জীববিজ্ঞান', 'Cell and Molecular Biology', 4),
  ('233114', 'প্রাণিবিদ্যা ব্যবহারিক-৩', 'Zoology Practical-III', 4),
  ('243101', 'প্রয়োগিক ও অর্থনৈতিক প্রাণিবিদ্যা', 'Applied and Economic Zoology', 4),
  ('243103', 'জেনেটিক ইঞ্জিনিয়ারিং ও বায়োটেকনোলজি', 'Genetic Engineering and Biotechnology', 4),
  ('243105', 'জীবপরিসংখ্যান ও গবেষণা পদ্ধতি', 'Biostatistics and Research Methodology', 4),
  ('243107', 'অণুজীববিজ্ঞান ও বিকিরণ জীববিজ্ঞান', 'Microbiology and Radiation Biology', 4),
  ('243109', 'পরজীবীবিদ্যা', 'Parasitology', 4),
  ('243111', 'কীটতত্ত্ব', 'Entomology', 4),
  ('243113', 'মৎস্য জীববিজ্ঞান', 'Fisheries Biology', 4),
  ('243115', 'বন্যপ্রাণী জীববিজ্ঞান', 'Wildlife Biology', 4),
  ('243116', 'প্রাণিবিদ্যা ব্যবহারিক-৪', 'Zoology Practical-IV', 4),
  ('243118', 'মৌখিক পরীক্ষা', 'Viva-voce', 4),
  ('313101', 'উচ্চতর জীববিজ্ঞান', 'Advance Biology', 4),
  ('313103', 'বন্যপ্রাণী বাস্তুবিদ্যা', 'Wildlife Ecology', 4),
  ('313105', 'হার্পেটোলজি (উভচর ও সরীসৃপ)', 'Herpetology (Amphibia and Reptile)', 4),
  ('313107', 'পক্ষিবিদ্যা', 'Ornithology', 4),
  ('313109', 'স্তন্যপায়ীবিদ্যা', 'Mammalology', 4),
  ('313111', 'বন্যপ্রাণী ব্যবস্থাপনা', 'Wildlife Management', 4),
  ('313113', 'বন্যপ্রাণী অর্থনীতি ও সংরক্ষণ জীববিজ্ঞান', 'Wildlife Economy and Conservation Biology', 4),
  ('313114', 'থিসিস/তত্ত্ব (বন্যপ্রাণী জীববিজ্ঞান)', 'Thesis/Theory (Wildlife Biology)', 6),
  ('313115', 'মাছের শ্রেণিবিন্যাস, মাছের শারীরতত্ত্ব ও ইকথিওলজি', 'Fish Taxonomy, Fish Physiology and Ichthyology', 4),
  ('313116', 'মৌখিক পরীক্ষা (বন্যপ্রাণী জীববিজ্ঞান থিসিস)', 'Viva-Voce (Wildlife Biology Thesis)', 2),
  ('313117', 'মাছের জীববিজ্ঞান, জলজ পুষ্টি ও জনসংখ্যা গতিবিদ্যা', 'Fish Biology, Aquaculture nutrition and Population dynamics', 4),
  ('313118', 'ব্যবহারিক (বন্যপ্রাণী জীববিজ্ঞান)', 'Practical (Wildlife Biology)', 6),
  ('313119', 'মাছের বাস্তুবিদ্যা, মাছের লিমনোলজি ও সমুদ্রবিজ্ঞান', 'Fish Ecology, Fish limnology and Oceanography', 4),
  ('313120', 'মৌখিক পরীক্ষা (বন্যপ্রাণী জীববিজ্ঞান ব্যবহারিক)', 'Viva-Voce (Wildlife Biology Practical)', 2),
  ('313121', 'জলজ চাষ ও মৎস্য প্রযুক্তি এবং আহরণ', 'Aquaculture and Fisheries Technology & Harvesting', 4),
  ('313122', 'থিসিস/তত্ত্ব (মৎস্য)', 'Thesis/Theory (Fisheries)', 6),
  ('313123', 'মাছ প্রক্রিয়াজাতকরণ ও হ্যান্ডলিং, মৎস্য সম্পদ ও ব্যবস্থাপনা এবং সম্প্রসারণ, অর্থনীতি, গ্রামীণ সমাজবিজ্ঞান, বিপণন ও সমবায়', 'Fish Processing & Handling, Fisheries resources & Management and Extension, Economics, Rural sociology, Marketing & Cooperation', 4),
  ('313124', 'মৌখিক পরীক্ষা (মৎস্য থিসিস)', 'Viva-Voce (Fisheries Thesis)', 2),
  ('313125', 'মাছের জিনতত্ত্ব এবং মাছের রোগতত্ত্ব ও পরজীবীবিদ্যা', 'Fish Genetics and Fish Pathology & Parasitology', 4),
  ('313126', 'ব্যবহারিক (মৎস্য)', 'Practical (Fisheries)', 6),
  ('313127', 'কীটের অঙ্গসংস্থান ও কীটের শ্রেণিবিন্যাস', 'Insect Morphology and Insect Taxonomy', 4),
  ('313128', 'মৌখিক পরীক্ষা (মৎস্য ব্যবহারিক)', 'Viva-Voce (Fisheries Practical)', 2),
  ('313129', 'কীটের শারীরতত্ত্ব ও কীটের ভ্রূণতত্ত্ব', 'Insect Physiology and Insect Embryology', 4),
  ('313130', 'থিসিস/তত্ত্ব (কীটতত্ত্ব)', 'Thesis/Theory (Entomology)', 6),
  ('313131', 'কীটের বাস্তুবিদ্যা ও কীটের আচরণ', 'Insect Ecology and Insect Behavior', 4),
  ('313132', 'মৌখিক পরীক্ষা (কীটতত্ত্ব থিসিস)', 'Viva-Voce (Entomology Thesis)', 2),
  ('313133', 'চিকিৎসা কীটতত্ত্ব ও পশু চিকিৎসা কীটতত্ত্ব', 'Medical Entomology and Veterinary Entomology', 4),
  ('313134', 'ব্যবহারিক (কীটতত্ত্ব)', 'Practical (Entomology)', 6),
  ('313135', 'বিষবিদ্যা, কৃষি ও বন কীটতত্ত্ব এবং পোকামাকড় দমন ব্যবস্থাপনা', 'Toxicology, Agriculture and Forest Entomology and Insect Pest Management', 4),
  ('313136', 'মৌখিক পরীক্ষা (কীটতত্ত্ব ব্যবহারিক)', 'Viva-Voce (Entomology Practical)', 2),
  ('313137', 'কীটের জিনতত্ত্ব ও আণবিক জীববিজ্ঞান', 'Insect Genetics and Molecular Biology', 4)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) -------------
-- 70 offerings. semester is NULL (annual system).
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  -- honours / year 1
  ('211501', 'zoology', 'honours', 1, NULL, '2013-14', 'core'),
  ('212807', 'zoology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212808', 'zoology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212905', 'zoology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212906', 'zoology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213007', 'zoology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213008', 'zoology', 'honours', 1, NULL, '2013-14', 'optional'),
  ('213101', 'zoology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213103', 'zoology', 'honours', 1, NULL, '2013-14', 'core'),
  ('213104', 'zoology', 'honours', 1, NULL, '2013-14', 'core'),
  -- honours / year 2
  ('221109', 'zoology', 'honours', 2, NULL, '2013-14', 'core'),
  ('222807', 'zoology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222809', 'zoology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222909', 'zoology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222910', 'zoology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223007', 'zoology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223008', 'zoology', 'honours', 2, NULL, '2013-14', 'optional'),
  ('223101', 'zoology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223103', 'zoology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223105', 'zoology', 'honours', 2, NULL, '2013-14', 'core'),
  ('223106', 'zoology', 'honours', 2, NULL, '2013-14', 'core'),
  -- honours / year 3
  ('233101', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233103', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233105', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233107', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233109', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233111', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233113', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  ('233114', 'zoology', 'honours', 3, NULL, '2013-14', 'core'),
  -- honours / year 4
  ('243101', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243103', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243105', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243107', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243109', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243111', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243113', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243115', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243116', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  ('243118', 'zoology', 'honours', 4, NULL, '2013-14', 'core'),
  -- masters-final (one-year master's)
  ('313101', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313103', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313105', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313107', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313109', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313111', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313113', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313114', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313115', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313116', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313117', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313118', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313119', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313120', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313121', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313122', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313123', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313124', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313125', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313126', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313127', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313128', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313129', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313130', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313131', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313132', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313133', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313134', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313135', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313136', 'zoology', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313137', 'zoology', 'masters-final', 1, NULL, '2013-14', 'optional')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
