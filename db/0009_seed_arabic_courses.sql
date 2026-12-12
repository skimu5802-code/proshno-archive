-- =============================================================================
-- proshnoarchive.com  |  0009_seed_arabic_courses.sql  |  PostgreSQL 16+
-- Arabic (NU) course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1201 | slug arabic | name_bn আরবি
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- All offerings are core (the syllabus has no optional/alternative papers).
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211201', 'আল-কুরআন ও আল-হাদিস', 'Al-Quran and Al-Hadith', 4),
  ('211203', 'আরবি সাহিত্যের ইতিহাস (৫০০-৭৫০ খ্রি.)', 'History of Arabic Literature (500-750 AD)', 4),
  ('211205', 'যোগাযোগমূলক আরবি-১', 'Communicative Arabic-I', 4),
  ('211207', 'আরবি ব্যাকরণ (সরফ)', 'Arabic Grammar (Sarf)', 4),
  ('211209', 'ইসলামী আদর্শ-১', 'Islamic Ideology-I', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221201', 'ক্লাসিক্যাল কবিতা', 'Classical Poetry', 4),
  ('221203', 'যোগাযোগমূলক আরবি-২', 'Communicative Arabic-2', 4),
  ('221205', 'আরবি ব্যাকরণ (নাহু)', 'Arabic Grammar (Nahu)', 4),
  ('221207', 'আরবি সাহিত্যের ইতিহাস (৭৫০-১২৫৮ খ্রি.)', 'History of Arabic Literature (750-1258 AD)', 4),
  ('221209', 'ইসলামী আদর্শ-২', 'Islamic Ideology-2', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231201', 'ক্লাসিক্যাল গদ্য', 'Classical Prose', 4),
  ('231203', 'আধুনিক গদ্য', 'Modern Prose', 4),
  ('231205', 'যোগাযোগমূলক আরবি-৩', 'Communicative Arabic-III', 4),
  ('231207', 'আরবি সাহিত্যের ইতিহাস (১২৫৮-১৭৯৮ খ্রি.)', 'History of Arabic Literature (1258-1798 AD)', 4),
  ('231209', 'ইলমুল বালাগাত ও ইলমুল আরুদ', 'Ilmul Balagah and Ilmul Arud', 4),
  ('231211', 'ইসলামের ইতিহাস (৫৭০-৭৫০ খ্রি.)', 'History of Islam (570-750 AD)', 4),
  ('231213', 'আরবি ভাষাতত্ত্ব ও আরবি সাহিত্য সমালোচনা (তাত্ত্বিক)', 'Arabic Philology and Arabic Literary Criticism (Theoretical)', 4),
  ('231215', 'মুসলিম দর্শন-১', 'Muslim Philosophy-I', 4),
  ('241201', 'আধুনিক কবিতা', 'Modern Poetry', 4),
  ('241203', 'আরবি সাহিত্যের ইতিহাস (১৭৮৯ খ্রি. থেকে বর্তমান)', 'History of Arabic Literature (1789-Till Now)', 4),
  ('241205', 'আরবি সাহিত্য সমালোচনা', 'Arabic Literary Criticism', 4),
  ('241207', 'আধুনিক গদ্য (উপন্যাস ও নাটক)', 'Modern Prose (Novel and Drama)', 4),
  ('241209', 'ইলমুল কালাম', 'Ilmul Kalam', 4),
  ('241211', 'যোগাযোগমূলক আরবি-৪', 'Communicative Arabic-IV', 4),
  ('241213', 'ইসলামের ইতিহাস (৭৫০-১২৫৮ খ্রি.)', 'History of Islam (750-1258 AD)', 4),
  ('241215', 'বাংলায় আরবি চর্চা', 'Studies of Arabic in Bengal', 4),
  ('241217', 'মুসলিম দর্শন-২', 'Muslim Philosophy-2', 4),
  ('241218', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311201', 'ক্লাসিক্যাল গদ্য', 'Classical Prose', 4),
  ('311203', 'ক্লাসিক্যাল কবিতা', 'Classical Poetry', 4),
  ('311205', 'আধুনিক গদ্য', 'Modern Prose', 4),
  ('311207', 'আধুনিক কবিতা', 'Modern Poetry', 4),
  ('311209', 'মধ্যপ্রাচ্যের ইতিহাস', 'History of Middle East', 4),
  ('311211', 'ইসলামী সভ্যতার ইতিহাস', 'History of Islamic Civilization', 4),
  ('311213', 'আরবি ক্যালিগ্রাফি', 'Arabic Calligraphy', 4),
  ('311214', 'টার্ম পেপার', 'Term Paper', 2),
  ('311216', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211201', 'arabic', 'honours', 1, NULL, '2013-14', 'core'),
  ('211203', 'arabic', 'honours', 1, NULL, '2013-14', 'core'),
  ('211205', 'arabic', 'honours', 1, NULL, '2013-14', 'core'),
  ('211207', 'arabic', 'honours', 1, NULL, '2013-14', 'core'),
  ('211209', 'arabic', 'honours', 1, NULL, '2013-14', 'core'),
  ('211501', 'arabic', 'honours', 1, NULL, '2013-14', 'core'),
  ('221201', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('221203', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('221205', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('221207', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('221209', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('221909', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'arabic', 'honours', 2, NULL, '2013-14', 'core'),
  ('231201', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231203', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231205', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231207', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231209', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231211', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231213', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('231215', 'arabic', 'honours', 3, NULL, '2013-14', 'core'),
  ('241201', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241203', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241205', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241207', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241209', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241211', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241213', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241215', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241217', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('241218', 'arabic', 'honours', 4, NULL, '2013-14', 'core'),
  ('311201', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311203', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311205', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311207', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311209', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311211', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311213', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311214', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311216', 'arabic', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;