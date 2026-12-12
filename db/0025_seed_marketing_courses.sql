-- =============================================================================
-- proshnoarchive.com  |  0025_seed_marketing_courses.sql  |  PostgreSQL 16+
-- মার্কেটিং (marketing) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty business-studies (ব্যবসা অধ্যয়ন অনুষদ) | code 2301 | slug marketing | name_bn মার্কেটিং
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('212301', 'ব্যবসায় পরিচিতি', 'Introduction to Business', 4),
  ('212303', 'মার্কেটিংয়ের নীতিমালা-১', 'Principles of Marketing-I', 4),
  ('212305', 'আর্থিক হিসাববিজ্ঞান', 'Financial Accounting', 4),
  ('212307', 'ব্যবস্থাপনার নীতিমালা', 'Principles of Management', 4),
  ('212309', 'কম্পিউটার পরিচিতি', 'Introduction to Computer', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('222301', 'ব্যবসায় যোগাযোগ', 'Business Communication', 4),
  ('222303', 'ফিন্যান্সের মৌলিক বিষয়', 'Fundamentals of Finance', 4),
  ('222305', 'ব্যবসায় পরিসংখ্যান-১', 'Business Statistics-I', 4),
  ('222307', 'ব্যবসায় গণিত', 'Business Mathematics', 4),
  ('222309', 'বীমা ও ঝুঁকি ব্যবস্থাপনা', 'Insurance and Risk Management', 4),
  ('222311', 'ব্যষ্টিক অর্থনীতি', 'Micro Economics', 4),
  ('222313', 'কৃষি বিপণন', 'Agricultural Marketing', 4),
  ('232301', 'মার্কেটিংয়ের নীতিমালা-২', 'Principles of Marketing-II', 4),
  ('232303', 'সাংগঠনিক আচরণ', 'Organizational Behavior', 4),
  ('232305', 'আর্থিক ব্যবস্থাপনা', 'Financial Management', 4),
  ('232307', 'ব্যবসায় পরিসংখ্যান-২', 'Business Statistics-II', 4),
  ('232309', 'বিজ্ঞাপন ও প্রসার', 'Advertising and Promotion', 4),
  ('232311', 'মার্কেটিংয়ের আইনগত দিক', 'Legal Aspects of Marketing', 4),
  ('232313', 'সামষ্টিক অর্থনীতি', 'Macro Economics', 4),
  ('232315', 'বাংলাদেশের কর ব্যবস্থা', 'Taxation in Bangladesh', 4),
  ('242301', 'মার্কেটিং ব্যবস্থাপনা', 'Marketing Management', 4),
  ('242303', 'মানবসম্পদ ব্যবস্থাপনা', 'Human Resource Management', 4),
  ('242305', 'আন্তর্জাতিক ব্যবসা', 'International Business', 4),
  ('242307', 'ভোক্তা আচরণ', 'Consumer Behavior', 4),
  ('242309', 'বিক্রয় ব্যবস্থাপনা', 'Sales Management', 4),
  ('242311', 'ব্র্যান্ড ব্যবস্থাপনা', 'Brand Management', 4),
  ('242313', 'উদ্যোক্তা উন্নয়ন', 'Entrepreneurship Development', 4),
  ('242315', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economics', 4),
  ('242317', 'মার্কেটিং গবেষণা', 'Marketing Research', 4),
  ('242318', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('312301', 'মার্কেটিং ব্যবস্থাপনা', 'Marketing Management', 4),
  ('312303', 'কৌশলগত মার্কেটিং', 'Strategic Marketing', 4),
  ('312305', 'সেবা মার্কেটিং', 'Services Marketing', 4),
  ('312307', 'বৈশ্বিক মার্কেটিং', 'Global Marketing', 4),
  ('312309', 'অলাভজনক প্রতিষ্ঠানের জন্য মার্কেটিং', 'Marketing for Non-Profit Organisations', 4),
  ('312311', 'ব্যবসায়িক মার্কেটিং', 'Business Marketing', 4),
  ('312313', 'উচ্চতর মার্কেটিং গবেষণা', 'Advanced Marketing Research', 4),
  ('312314', 'টার্ম পেপার', 'Term Paper', 2),
  ('312316', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('212301', 'marketing', 'honours', 1, NULL, '2013-14', 'core'),
  ('212303', 'marketing', 'honours', 1, NULL, '2013-14', 'core'),
  ('212305', 'marketing', 'honours', 1, NULL, '2013-14', 'core'),
  ('212307', 'marketing', 'honours', 1, NULL, '2013-14', 'core'),
  ('212309', 'marketing', 'honours', 1, NULL, '2013-14', 'core'),
  ('211501', 'marketing', 'honours', 1, NULL, '2013-14', 'core'),
  ('222301', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('222303', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('222305', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('222307', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('222309', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('222311', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('222313', 'marketing', 'honours', 2, NULL, '2013-14', 'core'),
  ('232301', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232303', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232305', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232307', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232309', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232311', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232313', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('232315', 'marketing', 'honours', 3, NULL, '2013-14', 'core'),
  ('242301', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242303', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242305', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242307', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242309', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242311', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242313', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242315', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242317', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('242318', 'marketing', 'honours', 4, NULL, '2013-14', 'core'),
  ('312301', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312303', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312305', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312307', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312309', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312311', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312313', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312314', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312316', 'marketing', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
