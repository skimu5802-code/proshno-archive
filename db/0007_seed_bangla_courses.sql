-- =============================================================================
-- proshnoarchive.com  |  0007_seed_bangla_courses.sql  |  PostgreSQL 16+
-- Bangla (NU) course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1001 | slug bangla | name_bn বাংলা
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks one of the "or" alternatives
--   (year 1: 212009 / 212111 / 211909; year 2: 222009 / 222115), all else core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211001', 'বাংলাদেশ এবং বাঙালির ইতিহাস ও সংস্কৃতি (প্রাচীনকাল থেকে ২০০০ খ্রিষ্টাব্দ পর্যন্ত)', 'History and Culture of Bangladesh and Bengalees (From Ancients to 2000 AD)', 4),
  ('211003', 'বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা', 'History of Bangla Language and Functional Bangla', 4),
  ('211005', 'বাংলা কবিতা-১', 'Bangla Poetry-1', 4),
  ('211007', 'বাংলা উপন্যাস-১', 'Bangla Novel-1', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221001', 'বাংলা সাহিত্যের ইতিহাস-১ (প্রাচীন ও মধ্যযুগ)', 'History of Bengali Literature-1 (Ancients and Medieval)', 4),
  ('221003', 'মধ্যযুগের কবিতা', 'Poetry of Medieval Age', 4),
  ('221005', 'বাংলা কবিতা-২', 'Bengali Poetry-2', 4),
  ('221007', 'বাংলা নাটক-১', 'Bengali Drama-1', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231001', 'বাংলা সাহিত্যের ইতিহাস-২ (আধুনিক যুগের প্রথম পর্ব : ১৮০১ খ্রি. থেকে ১৯৪৭ খ্রি. পর্যন্ত)', 'History of Bangla Literature-II, First part of Modern Age (1801-1947)', 4),
  ('231003', 'প্রাচীন ও মধ্যযুগের কবিতা', 'Poetry of Ancient and Medieval Age', 4),
  ('231005', 'বাংলা ছোটগল্প-১', 'Bangla Short Story-I', 4),
  ('231007', 'ফোকলোর তত্ত্ব ও বাংলা লোকসাহিত্য', 'Theory of Folklore and Bangla Folk Literature', 4),
  ('231009', 'রূপতত্ত্ব, রসতত্ত্ব, অলংকার, ছন্দ', 'Literary Forms, Literary Principles (Theory of Rasa), Ornamentation, Rhythm', 4),
  ('231011', 'বাংলা প্রবন্ধ-১', 'Bangla Prose-I', 4),
  ('231013', 'বাংলা রম্য ও ভ্রমণ সাহিত্য', 'Bangla Comedy and Literature of Traveling', 4),
  ('231015', 'বাংলা উপন্যাস-২', 'Bangla Novel-2', 4),
  ('241001', 'বাংলা সাহিত্যের ইতিহাস-৩ (১৯৪৭ থেকে ২০০০ সাল পর্যন্ত বাংলাদেশের সাহিত্যের বিকাশ)', 'History of Bangla Literature-3 (Development of Bangladeshi Literature Since 1947 to 2000)', 4),
  ('241003', 'বাংলা উপন্যাস-৩', 'Bangla Novel-3', 4),
  ('241005', 'পাশ্চাত্য সাহিত্যতত্ত্ব ও সাহিত্য সমালোচনার পদ্ধতি', 'Western Literary Theories and Methods of Literary Criticism', 4),
  ('241007', 'বাংলা নাটক-২', 'Bangla Drama-2', 4),
  ('241009', 'ধ্রুপদী সাহিত্য (অনূদিত)', 'Classical Literature (Translated)', 4),
  ('241011', 'বাংলা ছোটগল্প-২', 'Bangla Short-Stories-2', 4),
  ('241013', 'বাংলা কবিতা-৩', 'Bangla Poetry-3', 4),
  ('241015', 'ধ্বনিবিজ্ঞান ও ভাষাবিজ্ঞান', 'Phonetics and Linguistics', 4),
  ('241017', 'বাংলাদেশের মুক্তিযুদ্ধ বিষয়ক সাহিত্য', 'Literature on Bangladesh Liberation War', 4),
  ('241018', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311001', 'বাংলা কবিতা', 'Bangla Poetry', 4),
  ('311003', 'বাংলা উপন্যাস', 'Bangla Novel', 4),
  ('311005', 'বাংলা ছোটগল্প', 'Bangla Short Story', 4),
  ('311007', 'বাংলা নাটক', 'Bangla Drama', 4),
  ('311009', 'বাংলা প্রবন্ধ', 'Bangla Essay', 4),
  ('311011', 'বাংলাদেশের সাহিত্য : কবিতা, গল্প, উপন্যাস, প্রবন্ধ', 'The Literature of Bangladesh: Poetry, Story, Novel and Essay', 4),
  ('311013', 'ভাষা আন্দোলন ও মুক্তিযুদ্ধের সাহিত্য', 'Language Movement and the Literature on Liberation War', 4),
  ('311014', 'টার্ম পেপার', 'Term Paper', 2),
  ('311016', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211001', 'bangla', 'honours', 1, NULL, '2013-14', 'core'),
  ('211003', 'bangla', 'honours', 1, NULL, '2013-14', 'core'),
  ('211005', 'bangla', 'honours', 1, NULL, '2013-14', 'core'),
  ('211007', 'bangla', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'bangla', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'bangla', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'bangla', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'bangla', 'honours', 1, NULL, '2013-14', 'core'),
  ('221001', 'bangla', 'honours', 2, NULL, '2013-14', 'core'),
  ('221003', 'bangla', 'honours', 2, NULL, '2013-14', 'core'),
  ('221005', 'bangla', 'honours', 2, NULL, '2013-14', 'core'),
  ('221007', 'bangla', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'bangla', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'bangla', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'bangla', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'bangla', 'honours', 2, NULL, '2013-14', 'core'),
  ('231001', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231003', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231005', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231007', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231009', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231011', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231013', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('231015', 'bangla', 'honours', 3, NULL, '2013-14', 'core'),
  ('241001', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241003', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241005', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241007', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241009', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241011', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241013', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241015', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241017', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('241018', 'bangla', 'honours', 4, NULL, '2013-14', 'core'),
  ('311001', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311003', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311005', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311007', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311009', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311011', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311013', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311014', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311016', 'bangla', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;