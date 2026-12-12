-- =============================================================================
-- proshnoarchive.com  |  0012_seed_history_courses.sql  |  PostgreSQL 16+
-- ইতিহাস (history) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1501 | slug history | name_bn ইতিহাস
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211503', 'ইতিহাস পরিচিতি', 'Introduction to History', 4),
  ('211505', 'বাংলার ইতিহাস (প্রাচীনকাল থেকে ১২০৪ খ্রি. পর্যন্ত)', 'History of Bengal (from earliest times to 1204)', 4),
  ('211507', 'দক্ষিণ এশিয়ার ইতিহাস (১৫২৬ খ্রি. পর্যন্ত)', 'History of South Asia up to 1526', 4),
  ('211509', 'ইসলামের রাজনৈতিক ও সাংস্কৃতিক ইতিহাস (১২৫৮ খ্রি. পর্যন্ত)', 'Political and Cultural History of Islam up to 1258', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221501', 'দক্ষিণ এশিয়ার ইতিহাস (১৫২৬-১৭৫৭)', 'History of South Asia, 1526-1757', 4),
  ('221503', 'বাংলার ইতিহাস (১২০৪-১৭৬৫)', 'History of Bengal, 1204-1765', 4),
  ('221505', 'প্রাচীন সভ্যতার ইতিহাস', 'History of Ancient Civilization', 4),
  ('221507', 'মধ্যযুগীয় সভ্যতার ইতিহাস', 'History of Medieval Civilization', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231501', 'বাংলার ইতিহাস (১৭৬৫-১৯০৫)', 'History of Bengal, 1765-1905', 4),
  ('231503', 'দক্ষিণ এশিয়ার ইতিহাস (১৭৫৭-১৮৫৭)', 'History of South Asia, 1757-1857', 4),
  ('231505', 'পশ্চিম এশিয়ার ইতিহাস (১৫৬০-১৯১৪)', 'History of West Asia, 1560-1914', 4),
  ('231507', 'যুক্তরাষ্ট্রের ইতিহাস (১৭৭৬-১৮৬০)', 'History of United States, 1776-1860', 4),
  ('231509', 'ইংল্যান্ডের ইতিহাস (১৪৮৫-১৯৪৫)', 'History of England, 1485 to 1945', 4),
  ('231511', 'ঔপনিবেশিক যুগ থেকে আফ্রিকার ইতিহাস', 'History of Africa Since Colonial Period', 4),
  ('231513', 'ইউরোপের ইতিহাস (১৪৫৩-১৮১৫)', 'History of Europe, 1453-1815', 4),
  ('231515', 'আধুনিক যুগে দূর প্রাচ্য ও দক্ষিণ-পূর্ব এশিয়া', 'Far East and South-East Asia in Modern Times', 4),
  ('241501', 'দক্ষিণ এশিয়ার ইতিহাস (১৮৫৭-১৯৪৭)', 'History of South Asia 1857-1947', 4),
  ('241503', 'বাংলার ইতিহাস (১৯০৫-১৯৪৭)', 'History of Bengal 1905-1947', 4),
  ('241505', 'ব্রিটিশ ঔপনিবেশিক শাসনাধীন ভারতের সাংবিধানিক ইতিহাস (১৭৭৩-১৯৪৭)', 'Constitutional History of India under British Colonial Rule 1773-1947', 4),
  ('241507', 'আধুনিক যুগে পশ্চিম এশিয়া (১৯৪৫ খ্রি. পর্যন্ত)', 'West Asia in Modern Times up to 1945', 4),
  ('241509', 'রাশিয়া ও সোভিয়েত ইউনিয়নের ইতিহাস (১৯৪৫ খ্রি. পর্যন্ত)', 'History of Russia and Soviet Union up to 1945', 4),
  ('241511', 'যুক্তরাষ্ট্রের ইতিহাস (১৮৬১-১৯৪৫)', 'History of United States 1861-1945', 4),
  ('241513', 'ইউরোপের ইতিহাস (১৮১৫-১৯৩৯)', 'History of Europe 1815-1939', 4),
  ('241515', 'বাংলাদেশ : জাতীয় সংস্কৃতি ও ঐতিহ্য', 'Bangladesh: National Culture and Heritage', 4),
  ('241517', 'প্রতিরোধ আন্দোলন ও নিম্নবর্গের ইতিহাস (নির্বাচিত বিষয়)', 'History of Resistance Movement and Subalterns (Selected Topics)', 4),
  ('241518', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311501', 'ইতিহাসতত্ত্ব ও গবেষণা পদ্ধতি', 'Historiography and Research Methodology', 4),
  ('311503', '১৯১৯ সাল থেকে ইউরোপ ও আমেরিকার ইতিহাস', 'History of Europe and America since 1919', 4),
  ('311505', 'ঊনবিংশ ও বিংশ শতাব্দীতে দক্ষিণ এশিয়ার জাতীয়তাবাদ ও জাতীয় আন্দোলন', 'Nationalism and National Movements in 19th and 20th Century of South Asia', 4),
  ('311507', 'বাংলার সাংস্কৃতিক, সামাজিক ও অর্থনৈতিক দিক (নির্বাচিত বিষয়)', 'Cultural, Social and Economic Aspects of Bengal (Selected Topics)', 4),
  ('311509', '১৯৭২ সাল থেকে বাংলাদেশের ইতিহাস', 'History of Bangladesh Since 1972', 4),
  ('311511', '১৯৪৭ সাল থেকে দক্ষিণ এশিয়ার ইতিহাস (বাংলাদেশ ব্যতীত)', 'History of South Asia Since 1947 (Excluding Bangladesh)', 4),
  ('311513', 'আন্তর্জাতিক আইন', 'International Law', 4),
  ('311514', 'টার্ম পেপার', 'Term Paper', 2),
  ('311516', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211503', 'history', 'honours', 1, NULL, '2013-14', 'core'),
  ('211505', 'history', 'honours', 1, NULL, '2013-14', 'core'),
  ('211507', 'history', 'honours', 1, NULL, '2013-14', 'core'),
  ('211509', 'history', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'history', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'history', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'history', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'history', 'honours', 1, NULL, '2013-14', 'core'),
  ('221501', 'history', 'honours', 2, NULL, '2013-14', 'core'),
  ('221503', 'history', 'honours', 2, NULL, '2013-14', 'core'),
  ('221505', 'history', 'honours', 2, NULL, '2013-14', 'core'),
  ('221507', 'history', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'history', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'history', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222209', 'history', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'history', 'honours', 2, NULL, '2013-14', 'core'),
  ('231501', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231503', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231505', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231507', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231509', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231511', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231513', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('231515', 'history', 'honours', 3, NULL, '2013-14', 'core'),
  ('241501', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241503', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241505', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241507', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241509', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241511', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241513', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241515', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241517', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('241518', 'history', 'honours', 4, NULL, '2013-14', 'core'),
  ('311501', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311503', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311505', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311507', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311509', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311511', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311513', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311514', 'history', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311516', 'history', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
