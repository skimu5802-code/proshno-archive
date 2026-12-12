-- =============================================================================
-- proshnoarchive.com  |  0027_seed_accounting-and-information-systems_courses.sql  |  PostgreSQL 16+
-- হিসাববিজ্ঞান (accounting-and-information-systems) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty business-studies (ব্যবসা অধ্যয়ন অনুষদ) | code 2501 | slug accounting-and-information-systems | name_bn হিসাববিজ্ঞান
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('212501', 'হিসাববিজ্ঞানের নীতিমালা', 'Principles of Accounting', 4),
  ('212503', 'ফিন্যান্সের নীতিমালা', 'Principles of Finance', 4),
  ('212505', 'মার্কেটিংয়ের নীতিমালা', 'Principles of Marketing', 4),
  ('212507', 'ব্যবস্থাপনার নীতিমালা', 'Principles of Management', 4),
  ('212509', 'ব্যষ্টিক অর্থনীতি', 'Micro Economics', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('222501', 'কম্পিউটার ও তথ্যপ্রযুক্তি (হিসাববিজ্ঞান)', 'Computer and Information Technology (Accounting)', 4),
  ('222503', 'বাংলাদেশের কর ব্যবস্থা', 'Taxation in Bangladesh', 4),
  ('222505', 'মধ্যবর্তী হিসাববিজ্ঞান', 'Intermediate Accounting', 4),
  ('222507', 'ব্যবসায় গণিত', 'Business Mathematics', 4),
  ('222509', 'ব্যবসায় পরিসংখ্যান', 'Business Statistics', 4),
  ('222511', 'সামষ্টিক অর্থনীতি', 'Macro Economics', 4),
  ('222513', 'ব্যবসায় যোগাযোগ ও প্রতিবেদন লিখন', 'Business Communication and Report Writing', 4),
  ('232501', 'নিরীক্ষা ও নিশ্চয়তা', 'Audit and Assurance', 4),
  ('232503', 'উচ্চতর হিসাববিজ্ঞান-১', 'Advanced Accounting-I', 4),
  ('232505', 'ব্যয় হিসাববিজ্ঞান', 'Cost Accounting', 4),
  ('232507', 'ব্যবস্থাপনা হিসাববিজ্ঞান (ইংরেজিতে)', 'Management Accounting (In English)', 4),
  ('232509', 'ব্যবসা ও বাণিজ্যিক আইন', 'Business and Commercial Laws', 4),
  ('232511', 'উদ্যোক্তাতত্ত্ব', 'Entrepreneurship', 4),
  ('232513', 'আর্থিক ব্যবস্থাপনা', 'Financial Management', 4),
  ('232515', 'ব্যাংকিং ও বীমা : তত্ত্ব, আইন ও হিসাব', 'Banking and Insurance Theories, Laws and Accounts', 4),
  ('242501', 'হিসাববিজ্ঞান তত্ত্ব', 'Accounting Theory', 4),
  ('242503', 'উচ্চতর নিরীক্ষা ও পেশাগত নীতিশাস্ত্র', 'Advanced Auditing and Professional Ethics', 4),
  ('242505', 'হিসাব তথ্য ব্যবস্থা', 'Accounting Information Systems', 4),
  ('242507', 'সাংগঠনিক আচরণ', 'Organizational Behavior', 4),
  ('242509', 'কর্পোরেট আইন ও চর্চা', 'Corporate Law and Practices', 4),
  ('242511', 'কার্যকরী মূলধন ব্যবস্থাপনা ও আর্থিক বিবরণী বিশ্লেষণ', 'Working Capital Management and Financial Statement Analysis', 4),
  ('242513', 'উচ্চতর হিসাববিজ্ঞান-২', 'Advanced Accounting-II', 4),
  ('242515', 'বিনিয়োগ বিশ্লেষণ ও পোর্টফোলিও ব্যবস্থাপনা', 'Investment Analysis and Portfolio Management', 4),
  ('242517', 'গবেষণা পদ্ধতি (ইংরেজিতে)', 'Research Methodology (In English)', 4),
  ('242518', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('312501', 'ফলিত হিসাববিজ্ঞান তত্ত্ব', 'Applied Accounting Theory', 4),
  ('312503', 'উচ্চতর ব্যয় হিসাববিজ্ঞান', 'Advanced Cost Accounting', 4),
  ('312505', 'কৌশলগত ব্যবস্থাপনা হিসাববিজ্ঞান', 'Strategic Management Accounting', 4),
  ('312507', 'কৌশলগত ব্যবস্থাপনা', 'Strategic Management', 4),
  ('312509', 'কর্পোরেট গভর্ন্যান্স', 'Corporate Governance', 4),
  ('312511', 'কর্পোরেট আর্থিক প্রতিবেদন', 'Corporate Financial Reporting', 4),
  ('312513', 'কর্পোরেট কর পরিকল্পনা', 'Corporate Tax Planning', 4),
  ('312514', 'টার্ম পেপার', 'Term Paper', 2),
  ('312516', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('212501', 'accounting-and-information-systems', 'honours', 1, NULL, '2013-14', 'core'),
  ('212503', 'accounting-and-information-systems', 'honours', 1, NULL, '2013-14', 'core'),
  ('212505', 'accounting-and-information-systems', 'honours', 1, NULL, '2013-14', 'core'),
  ('212507', 'accounting-and-information-systems', 'honours', 1, NULL, '2013-14', 'core'),
  ('212509', 'accounting-and-information-systems', 'honours', 1, NULL, '2013-14', 'core'),
  ('211501', 'accounting-and-information-systems', 'honours', 1, NULL, '2013-14', 'core'),
  ('222501', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('222503', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('222505', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('222507', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('222509', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('222511', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('222513', 'accounting-and-information-systems', 'honours', 2, NULL, '2013-14', 'core'),
  ('232501', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232503', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232505', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232507', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232509', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232511', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232513', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('232515', 'accounting-and-information-systems', 'honours', 3, NULL, '2013-14', 'core'),
  ('242501', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242503', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242505', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242507', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242509', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242511', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242513', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242515', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242517', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('242518', 'accounting-and-information-systems', 'honours', 4, NULL, '2013-14', 'core'),
  ('312501', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312503', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312505', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312507', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312509', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312511', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312513', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312514', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312516', 'accounting-and-information-systems', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
