-- =============================================================================
-- proshnoarchive.com  |  0008_seed_english_courses.sql  |  PostgreSQL 16+
-- English (NU) course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1101 | slug english | name_bn ইংরেজি
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks one of the "or" alternatives
--   (year 1: 212009 / 212111 / 211909; year 2: 222009 / 222115;
--    year 4: 241117 / 241119), all else core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211101', 'ইংরেজি পঠন দক্ষতা', 'English Reading Skills', 4),
  ('211103', 'ইংরেজি লিখন দক্ষতা', 'English Writing Skills', 4),
  ('211105', 'কবিতা পরিচিতি', 'Introduction to Poetry', 4),
  ('211107', 'গদ্য পরিচিতি : কথাসাহিত্য ও অকথাসাহিত্য', 'Introduction to Prose: Fiction and Non-Fiction', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221101', 'নাটক পরিচিতি', 'Introduction to Drama', 4),
  ('221103', 'রোমান্টিক কবিতা', 'Romantic Poetry', 4),
  ('221105', 'উন্নত পঠন ও লিখন', 'Advanced Reading and Writing', 4),
  ('221107', 'ইংরেজি সাহিত্যের ইতিহাস', 'History of English Literature', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('231101', 'এলিজাবেথীয় ও জ্যাকোবীয় নাটক', 'Elizabethan and Jacobean Drama', 4),
  ('231103', 'ষোড়শ ও সপ্তদশ শতাব্দীর কবিতা', '16th and 17th Century Poetry', 4),
  ('231105', 'সপ্তদশ ও অষ্টাদশ শতাব্দীর অকাল্পনিক গদ্য', '17th and 18th Century Non-Fictional Prose', 4),
  ('231107', 'রেস্টোরেশন ও অষ্টাদশ শতাব্দীর কথাসাহিত্য', 'Restoration and Eighteenth Century Fiction', 4),
  ('231109', 'রেস্টোরেশন ও অষ্টাদশ শতাব্দীর কবিতা ও নাটক', 'Restoration and Eighteenth Century Poetry and Drama', 4),
  ('231111', 'ভিক্টোরীয় কবিতা', 'Victorian Poetry', 4),
  ('231113', 'সাহিত্য সমালোচনা পরিচিতি (রোমান্টিক যুগ পর্যন্ত)', 'Introduction to Literary Criticism (Up to Romantic Period)', 4),
  ('231115', 'ভাষাবিজ্ঞান পরিচিতি', 'Introduction to Linguistics', 4),
  ('241101', 'ঊনবিংশ শতাব্দীর উপন্যাস', 'Nineteenth Century Novel', 4),
  ('241103', 'বিংশ শতাব্দীর কবিতা', 'Twentieth Century Poetry', 4),
  ('241105', 'আধুনিক নাটক', 'Modern Drama', 4),
  ('241107', 'বিংশ শতাব্দীর উপন্যাস', 'Twentieth Century Novel', 4),
  ('241109', 'আমেরিকান কবিতা', 'American Poetry', 4),
  ('241111', 'আমেরিকান সাহিত্য : কথাসাহিত্য ও নাটক', 'American Literature: Fiction and Drama', 4),
  ('241113', 'অনূদিত ধ্রুপদী সাহিত্য', 'Classics in Translation', 4),
  ('241115', 'সাহিত্য সমালোচনা (ভিক্টোরীয় থেকে আধুনিক যুগ)', 'Literary Criticism (From Victorian to Modern Age)', 4),
  ('241117', 'ইউরোপীয় মহাদেশীয় সাহিত্য', 'Continental Literature', 4),
  ('241119', 'ভাষা শিক্ষাদানের পদ্ধতি ও কৌশল', 'Approaches and Methods of Language Teaching', 4),
  ('241120', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311101', 'চসার', 'Chaucer', 4),
  ('311103', 'উইলিয়াম শেক্সপিয়ার', 'W. Shakespeare', 4),
  ('311105', 'আধুনিক কবিতা', 'Modern Poetry', 4),
  ('311107', 'আধুনিক নাটক', 'Modern Drama', 4),
  ('311109', 'আধুনিক উপন্যাস', 'Modern Novel', 4),
  ('311111', 'গদ্য', 'Prose', 4),
  ('311113', 'দক্ষিণ এশীয় ও আফ্রিকান সাহিত্য', 'South Asian and African Literature', 4),
  ('311114', 'টার্ম পেপার', 'Term Paper', 2),
  ('311116', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211101', 'english', 'honours', 1, NULL, '2013-14', 'core'),
  ('211103', 'english', 'honours', 1, NULL, '2013-14', 'core'),
  ('211105', 'english', 'honours', 1, NULL, '2013-14', 'core'),
  ('211107', 'english', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'english', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'english', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'english', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'english', 'honours', 1, NULL, '2013-14', 'core'),
  ('221101', 'english', 'honours', 2, NULL, '2013-14', 'core'),
  ('221103', 'english', 'honours', 2, NULL, '2013-14', 'core'),
  ('221105', 'english', 'honours', 2, NULL, '2013-14', 'core'),
  ('221107', 'english', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'english', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'english', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'english', 'honours', 2, NULL, '2013-14', 'core'),
  ('231101', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231103', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231105', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231107', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231109', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231111', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231113', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('231115', 'english', 'honours', 3, NULL, '2013-14', 'core'),
  ('241101', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241103', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241105', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241107', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241109', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241111', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241113', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241115', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('241117', 'english', 'honours', 4, NULL, '2013-14', 'optional'),
  ('241119', 'english', 'honours', 4, NULL, '2013-14', 'optional'),
  ('241120', 'english', 'honours', 4, NULL, '2013-14', 'core'),
  ('311101', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311103', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311105', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311107', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311109', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311111', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311113', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311114', 'english', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311116', 'english', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;