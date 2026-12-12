-- =============================================================================
-- proshnoarchive.com  |  0011_seed_pali_courses.sql  |  PostgreSQL 16+
-- পালি (pali) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1401 | slug pali | name_bn পালি
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('311401', 'থেরবাদ বৌদ্ধ দর্শন', 'Theravada Buddhist Philosophy', 4),
  ('311403', 'মহাযান বৌদ্ধ দর্শন', 'Mahayana Buddhist Philosophy', 4),
  ('311405', 'বৌদ্ধ শিল্পকলা, প্রত্নতত্ত্ব ও মূর্তিতত্ত্ব', 'Buddhist Art, Archaeology and Iconography', 4),
  ('311407', 'পালি অট্ঠকথা সাহিত্য', 'Pali Atthakatha Literature', 4),
  ('311409', 'বৌদ্ধ ধর্মের ইতিহাস : ভারত ও বাংলাদেশ', 'History of Buddhism: India and Bangladesh', 4),
  ('311411', 'পালি সৃজনশীল রচনা', 'Pali Creative Writing', 4),
  ('311413', 'বাংলাদেশে বৌদ্ধ ধর্ম', 'Buddhism in Bangladesh', 4),
  ('311414', 'টার্ম পেপার', 'Term Paper', 2),
  ('311416', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('311401', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311403', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311405', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311407', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311409', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311411', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311413', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311414', 'pali', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311416', 'pali', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
