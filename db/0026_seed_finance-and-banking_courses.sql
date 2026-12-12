-- =============================================================================
-- proshnoarchive.com  |  0026_seed_finance-and-banking_courses.sql  |  PostgreSQL 16+
-- ফিন্যান্স এন্ড ব্যাংকিং (finance-and-banking) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty business-studies (ব্যবসা অধ্যয়ন অনুষদ) | code 2401 | slug finance-and-banking | name_bn ফিন্যান্স এন্ড ব্যাংকিং
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('212401', 'হিসাববিজ্ঞানের নীতিমালা', 'Principles of Accounting', 4),
  ('212403', 'ফিন্যান্সের নীতিমালা', 'Principles of Finance', 4),
  ('212405', 'মার্কেটিংয়ের নীতিমালা', 'Principles of Marketing', 4),
  ('212407', 'ব্যবস্থাপনার নীতিমালা', 'Principles of Management', 4),
  ('212409', 'ব্যষ্টিক অর্থনীতি', 'Micro Economics', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('222401', 'ব্যবসায় পরিসংখ্যান', 'Business Statistics', 4),
  ('222403', 'সামষ্টিক অর্থনীতি', 'Macro Economics', 4),
  ('222405', 'ব্যবসায় গণিত', 'Business Mathematics', 4),
  ('222407', 'ব্যাংকিং ও বীমার আইন ও চর্চা', 'Law and Practices of Banking and Insurance', 4),
  ('222409', 'কম্পিউটার ও তথ্যপ্রযুক্তি', 'Computer and Information Technology', 4),
  ('222411', 'ব্যবসায়ের আইনগত দিক', 'Legal Aspects of Business', 4),
  ('222413', 'ব্যবসায় যোগাযোগ ও প্রতিবেদন লিখন', 'Business Communication and Report Writing', 4),
  ('232401', 'পোর্টফোলিও ব্যবস্থাপনা', 'Portfolio Management', 4),
  ('232403', 'আর্থিক বিশ্লেষণ ও নিয়ন্ত্রণ', 'Financial Analysis and Control', 4),
  ('232405', 'উদ্যোক্তাতত্ত্ব', 'Entrepreneurship', 4),
  ('232407', 'ব্যবস্থাপনা হিসাববিজ্ঞান', 'Management Accounting', 4),
  ('232409', 'নিরীক্ষা', 'Auditing', 4),
  ('232411', 'ইসলামী ব্যাংকিং', 'Islamic Banking', 4),
  ('232413', 'আর্থিক সেবার বিপণন', 'Marketing of Financial Service', 4),
  ('232415', 'আর্থিক ব্যবস্থাপনা', 'Financial Management', 4),
  ('242401', 'আন্তর্জাতিক বাণিজ্য ও অর্থায়ন', 'International Trade and Finance', 4),
  ('242403', 'রাষ্ট্রীয় অর্থব্যবস্থা ও কর', 'Public Finance and Taxation', 4),
  ('242405', 'আর্থিক বাজার ও প্রতিষ্ঠান', 'Financial Market and Institutions', 4),
  ('242407', 'তুলনামূলক আর্থিক ব্যবস্থা', 'Comparative Financial System', 4),
  ('242409', 'মানবসম্পদ ব্যবস্থাপনা', 'Human Resource Management', 4),
  ('242411', 'ব্যবসায় গবেষণা পদ্ধতি', 'Business Research Methodology', 4),
  ('242413', 'এসএমই ও ক্ষুদ্রঋণ অর্থায়ন', 'SME and Micro Finance', 4),
  ('242415', 'ই-ব্যাংকিং ও ই-কমার্স', 'E-Banking and E-Commerce', 4),
  ('242417', 'কেন্দ্রীয় ব্যাংকিং', 'Central Banking', 4),
  ('242418', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('312401', 'বিনিয়োগ ব্যাংকিং ও লিজ ফাইন্যান্স', 'Investment Banking and Lease Finance', 4),
  ('312403', 'কর্পোরেট গভর্ন্যান্স', 'Corporate Governance', 4),
  ('312405', 'আন্তর্জাতিক আর্থিক ব্যবস্থাপনা', 'International Financial Management', 4),
  ('312407', 'কর্পোরেট ফাইন্যান্স', 'Corporate Finance', 4),
  ('312409', 'মুদ্রা ও রাজস্বনীতি', 'Monetary and Fiscal Policy', 4),
  ('312411', 'আর্থিক ডেরিভেটিভ', 'Financial Derivatives', 4),
  ('312413', 'প্রকল্প মূল্যায়ন ও ব্যবস্থাপনা', 'Project Appraisal and Management', 4),
  ('312415', 'রিটেইল ও ই-ব্যাংকিং', 'Retail and E-Banking', 4),
  ('312416', 'টার্ম পেপার', 'Term Paper', 2),
  ('312418', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('212401', 'finance-and-banking', 'honours', 1, NULL, '2013-14', 'core'),
  ('212403', 'finance-and-banking', 'honours', 1, NULL, '2013-14', 'core'),
  ('212405', 'finance-and-banking', 'honours', 1, NULL, '2013-14', 'core'),
  ('212407', 'finance-and-banking', 'honours', 1, NULL, '2013-14', 'core'),
  ('212409', 'finance-and-banking', 'honours', 1, NULL, '2013-14', 'core'),
  ('211501', 'finance-and-banking', 'honours', 1, NULL, '2013-14', 'core'),
  ('222401', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('222403', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('222405', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('222407', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('222409', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('222411', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('222413', 'finance-and-banking', 'honours', 2, NULL, '2013-14', 'core'),
  ('232401', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232403', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232405', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232407', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232409', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232411', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232413', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('232415', 'finance-and-banking', 'honours', 3, NULL, '2013-14', 'core'),
  ('242401', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242403', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242405', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242407', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242409', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242411', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242413', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242415', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242417', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('242418', 'finance-and-banking', 'honours', 4, NULL, '2013-14', 'core'),
  ('312401', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312403', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312405', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312407', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312409', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312411', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312413', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312415', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('312416', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312418', 'finance-and-banking', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
