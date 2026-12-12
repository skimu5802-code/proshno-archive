-- =============================================================================
-- proshnoarchive.com  |  0028_seed_management-studies_courses.sql  |  PostgreSQL 16+
-- ব্যবস্থাপনা (management-studies) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty business-studies (ব্যবসা অধ্যয়ন অনুষদ) | code 2601 | slug management-studies | name_bn ব্যবস্থাপনা
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('212601', 'ব্যবসায় পরিচিতি', 'Introduction to Business', 4),
  ('212603', 'ব্যবস্থাপনার নীতিমালা', 'Principles of Management', 4),
  ('212605', 'হিসাববিজ্ঞানের নীতিমালা', 'Principles of Accounting', 4),
  ('212607', 'মার্কেটিংয়ের নীতিমালা', 'Principles of Marketing', 4),
  ('212609', 'ব্যষ্টিক অর্থনীতি', 'Micro Economics', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('222601', 'মানবসম্পদ ব্যবস্থাপনা', 'Human Resource Management', 4),
  ('222603', 'ব্যবসায় যোগাযোগ (ইংরেজিতে)', 'Business Communication (In English)', 4),
  ('222605', 'ব্যবসায়ের আইনগত পরিবেশ', 'Legal Environment of Business', 4),
  ('222607', 'ফিন্যান্সের নীতিমালা', 'Principles of Finance', 4),
  ('222609', 'ব্যবসায় গণিত', 'Business Mathematics', 4),
  ('222611', 'কম্পিউটার ও তথ্যপ্রযুক্তি', 'Computer and Information Technology', 4),
  ('222613', 'সামষ্টিক অর্থনীতি', 'Macro Economics', 4),
  ('232601', 'অপারেশনস ম্যানেজমেন্ট', 'Operations Management', 4),
  ('232603', 'ব্যবসায় পরিসংখ্যান (ইংরেজিতে)', 'Business Statistics (In English)', 4),
  ('232605', 'সাংগঠনিক আচরণ', 'Organizational Behavior', 4),
  ('232607', 'বাংলাদেশের কর ব্যবস্থা', 'Taxation in Bangladesh', 4),
  ('232609', 'বীমা ও ঝুঁকি ব্যবস্থাপনা', 'Insurance and Risk Management', 4),
  ('232611', 'কোম্পানি আইন', 'Company Law', 4),
  ('232613', 'ব্যবস্থাপনা হিসাববিজ্ঞান (ইংরেজিতে)', 'Management Accounting (In English)', 4),
  ('232615', 'মার্কেটিং ব্যবস্থাপনা', 'Marketing Management', 4),
  ('242601', 'ব্যাংক ব্যবস্থাপনা', 'Bank Management', 4),
  ('242603', 'আর্থিক ব্যবস্থাপনা (ইংরেজিতে)', 'Financial Management (In English)', 4),
  ('242605', 'সাপ্লাই চেইন ম্যানেজমেন্ট', 'Supply Chain Management', 4),
  ('242607', 'শিল্প সম্পর্ক', 'Industrial Relations', 4),
  ('242609', 'প্রকল্প ব্যবস্থাপনা', 'Project Management', 4),
  ('242611', 'আন্তর্জাতিক বাণিজ্য', 'International Trade', 4),
  ('242613', 'বিনিয়োগ ব্যবস্থাপনা', 'Investment Management', 4),
  ('242615', 'বাংলাদেশের অর্থনীতি', 'Bangladesh Economy', 4),
  ('242617', 'উদ্যোক্তাতত্ত্ব', 'Entrepreneurship', 4),
  ('242618', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('312601', 'ব্যবস্থাপনা চিন্তাধারা', 'Management Thought', 4),
  ('312603', 'আন্তর্জাতিক ব্যবসা', 'International Business', 4),
  ('312605', 'ব্যবসায় গবেষণা', 'Business Research', 4),
  ('312607', 'কৌশলগত ব্যবস্থাপনা', 'Strategic Management', 4),
  ('312609', 'ব্যবস্থাপনা তথ্য ব্যবস্থা', 'Management Information System', 4),
  ('312611', 'প্রশিক্ষণ ও উন্নয়ন', 'Training and Development', 4),
  ('312613', 'পারিশ্রমিক ব্যবস্থাপনা', 'Compensation Management', 4),
  ('312614', 'টার্ম পেপার', 'Term Paper', 2),
  ('312616', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('212601', 'management-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('212603', 'management-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('212605', 'management-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('212607', 'management-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('212609', 'management-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('211501', 'management-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('222601', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222603', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222605', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222607', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222609', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222611', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222613', 'management-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('232601', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232603', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232605', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232607', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232609', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232611', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232613', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('232615', 'management-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('242601', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242603', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242605', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242607', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242609', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242611', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242613', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242615', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242617', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('242618', 'management-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('312601', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312603', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312605', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312607', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312609', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312611', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312613', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312614', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('312616', 'management-studies', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
