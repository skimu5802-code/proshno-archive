-- =============================================================================
-- proshnoarchive.com  |  0010_seed_sanskrit_courses.sql  |  PostgreSQL 16+
-- সংস্কৃত (sanskrit) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1301 | slug sanskrit | name_bn সংস্কৃত
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211301', 'সংস্কৃত ভাষা-১', 'Sanskrit Language-I', 4),
  ('211303', 'বৈদিক সাহিত্যের ইতিহাস', 'History of Vedic Literature', 4),
  ('211305', 'সংস্কৃত সাহিত্যের ইতিহাস', 'History of Sanskrit Literature', 4),
  ('211307', 'সংস্কৃত কথাসাহিত্য', 'Sanskrit Story Literature', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221301', 'সংস্কৃত ভাষা-২', 'Sanskrit Language-2', 4),
  ('221303', 'সংস্কৃত কাব্য', 'Sanskrit Poetry', 4),
  ('221305', 'সংস্কৃত গদ্য', 'Sanskrit Prose', 4),
  ('221307', 'সংস্কৃত অলংকারশাস্ত্র', 'Sanskrit Poetics', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('222209', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231301', 'সংস্কৃত ব্যাকরণ-১', 'Sanskrit Grammar-I', 4),
  ('231303', 'বৈদিক সাহিত্য ও ব্যাকরণ', 'Vedic Literature and Grammar', 4),
  ('231305', 'সংস্কৃত নাটক (কালিদাস ও কালিদাস-পূর্ব)', 'Sanskrit Drama (Kalidasa and Pre-Kalidasa)', 4),
  ('231307', 'বৈদিক ও সংস্কৃত ছন্দ', 'Vedic and Sanskrit Prosody', 4),
  ('231309', 'ভাষাবিজ্ঞান ও সংস্কৃত ভাষাতত্ত্ব', 'Linguistics and Sanskrit Philology', 4),
  ('231311', 'ভারতীয় দর্শন', 'Indian Philosophy', 4),
  ('231313', 'প্রাচীন ভারতের ইতিহাস ও সংস্কৃতি', 'Ancient Indian History and Culture', 4),
  ('231315', 'পাণ্ডুলিপি অধ্যয়ন', 'Manuscript Studies', 4),
  ('241301', 'সংস্কৃত ব্যাকরণ-২', 'Sanskrit Grammar-2', 4),
  ('241303', 'সংস্কৃত মহাকাব্য', 'Sanskrit Epic', 4),
  ('241305', 'পুরাণ ও দার্শনিক কাব্য', 'Purana and Philosophical Poem', 4),
  ('241307', 'কালিদাস-পরবর্তী সংস্কৃত নাটক', 'Post-Kalidasa Sanskrit Drama', 4),
  ('241309', 'সংস্কৃত নীতিকাব্য', 'Sanskrit Ethical Poem', 4),
  ('241311', 'সংস্কৃত ঐতিহাসিক কাব্য', 'Sanskrit Historical Poem', 4),
  ('241313', 'প্রাচীন ভারতের রাজনীতি', 'Ancient Indian Politics', 4),
  ('241315', 'বাংলার প্রত্নতত্ত্ব', 'Archaeology of Bengal', 4),
  ('241317', 'রচনা, সংরচনা ও অনুবাদ', 'Essay, Composition and Translation', 4),
  ('241318', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311301', 'প্রাচীন সংস্কৃত মহাকাব্য', 'Ancient Sanskrit Epic', 4),
  ('311303', 'সংস্কৃত রূপক', 'Sanskrit Drama', 4),
  ('311305', 'সংস্কৃত পদ্য ও গদ্য', 'Sanskrit Poetry and Prose', 4),
  ('311307', 'সংস্কৃত ব্যাকরণ', 'Sanskrit Grammar', 4),
  ('311309', 'ভারতীয় দর্শন', 'Indian Philosophy', 4),
  ('311311', 'সংস্কৃত অলংকার ও নাট্যতত্ত্ব', 'Sanskrit Rhetoric and Dramaturgy', 4),
  ('311313', 'পুরাণ সাহিত্য', 'Puranic Literature', 4),
  ('311315', 'রচনা ও অনুবাদ', 'Essay and Translation', 4),
  ('311316', 'টার্ম পেপার', 'Term Paper', 2),
  ('311318', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211301', 'sanskrit', 'honours', 1, NULL, '2013-14', 'core'),
  ('211303', 'sanskrit', 'honours', 1, NULL, '2013-14', 'core'),
  ('211305', 'sanskrit', 'honours', 1, NULL, '2013-14', 'core'),
  ('211307', 'sanskrit', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'sanskrit', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'sanskrit', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'sanskrit', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'sanskrit', 'honours', 1, NULL, '2013-14', 'core'),
  ('221301', 'sanskrit', 'honours', 2, NULL, '2013-14', 'core'),
  ('221303', 'sanskrit', 'honours', 2, NULL, '2013-14', 'core'),
  ('221305', 'sanskrit', 'honours', 2, NULL, '2013-14', 'core'),
  ('221307', 'sanskrit', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'sanskrit', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'sanskrit', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222209', 'sanskrit', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'sanskrit', 'honours', 2, NULL, '2013-14', 'core'),
  ('231301', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231303', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231305', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231307', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231309', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231311', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231313', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('231315', 'sanskrit', 'honours', 3, NULL, '2013-14', 'core'),
  ('241301', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241303', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241305', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241307', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241309', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241311', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241313', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241315', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241317', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('241318', 'sanskrit', 'honours', 4, NULL, '2013-14', 'core'),
  ('311301', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311303', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311305', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311307', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311309', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311311', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311313', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311315', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311316', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311318', 'sanskrit', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
