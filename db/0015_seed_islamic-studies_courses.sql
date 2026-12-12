-- =============================================================================
-- proshnoarchive.com  |  0015_seed_islamic-studies_courses.sql  |  PostgreSQL 16+
-- ইসলামিক স্টাডিজ (islamic-studies) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1801 | slug islamic-studies | name_bn ইসলামিক স্টাডিজ
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211801', 'কুরআন অধ্যয়ন', 'Quranic Studies', 4),
  ('211803', 'ইসলাম পরিচিতি', 'Introduction to Islam', 4),
  ('211805', 'ইসলামী দাওয়াহ পরিচিতি', 'Introduction to Islamic Dawah', 4),
  ('211807', 'আল-কালাম', 'Al-Kalam', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221801', 'কুরআনের প্রাথমিক জ্ঞান', 'Introductory Knowledge of Quran', 4),
  ('221803', 'আল-হাদিস অধ্যয়ন', 'Study of Al-Hadith', 4),
  ('221805', 'আস-সীরাতুন নাবাবিয়্যা', 'Al-Sirat al-Nabawiyya', 4),
  ('221807', 'ইসলামে সমাজব্যবস্থা ও পরিবার কল্যাণ', 'Social System and Family Welfare in Islam', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231801', 'আত-তাফসির অধ্যয়ন', 'Study of Al-Tafsir', 4),
  ('231803', 'তাফসির সাহিত্যের নীতি ও ইতিহাস', 'Principles and History of Tafsir Literature', 4),
  ('231805', 'মুসলিম দর্শন ও দার্শনিকগণ', 'Muslim Philosophy and Philosophers', 4),
  ('231807', 'সুফিবাদ ও কতিপয় বিশিষ্ট সুফি এবং তাঁদের অবদান', 'Sufism and Some Prominent Sufis and their Contribution', 4),
  ('231809', 'ইসলামের অর্থব্যবস্থা', 'Economic System in Islam', 4),
  ('231811', 'ইসলামী আইন, ব্যক্তিগত আইন ও উত্তরাধিকার আইন অধ্যয়ন', 'Study of Islamic Law, Personal Law and Law of Inheritance in Islam', 4),
  ('231813', 'ইসলামে নৈতিকতা ও মূল্যবোধ', 'Ethics and Values in Islam', 4),
  ('231815', 'মুসলিম বিশ্বের ইতিহাস', 'History of Muslim World', 4),
  ('241801', 'বাস্তব জীবনে রাসূলুল্লাহ (স.)-এর বাণী', 'Sayings of the Holy Prophet (SM) in the Practical Life', 4),
  ('241803', 'হাদিস সাহিত্যের নীতি ও ইতিহাস', 'Principles and History of Hadith Literature', 4),
  ('241805', 'ইসলামী ফিকহ শাস্ত্রের নীতি ও ইতিহাস', 'Principles and History of Islamic Jurisprudence', 4),
  ('241807', 'ইসলামে রাজনৈতিক ব্যবস্থা', 'Political System in Islam', 4),
  ('241809', 'বিশ্বের প্রধান ধর্মসমূহ অধ্যয়ন', 'Study of Major Religions of the World', 4),
  ('241811', 'ইসলামে ব্যাংকিং ও বীমা', 'Banking and Insurance in Islam', 4),
  ('241813', 'বিজ্ঞান ও প্রযুক্তিতে মুসলমানদের অবদান', 'Muslims'' Contribution to Science and Technology', 4),
  ('241815', 'ইসলামী সভ্যতা', 'Islamic Civilization', 4),
  ('241817', 'ইসলামে মানবাধিকার', 'Human Rights in Islam', 4),
  ('241818', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311801', 'আত-তাফসির অধ্যয়ন', 'Study of Al-Tafsir', 4),
  ('311803', 'আল-হাদিস অধ্যয়ন-১', 'Study of Al-Hadith-I', 4),
  ('311805', 'আল-হাদিস অধ্যয়ন-২', 'Study of Al-Hadith-II', 4),
  ('311807', 'পবিত্র কুরআন ও সুন্নাহর আলোকে দাওয়াহ', 'Da''wah in the Holy Quran and Sunnah', 4),
  ('311809', 'ধর্মের বিবর্তন ও দর্শন এবং তুলনামূলক ধর্মতত্ত্ব', 'Evolution and Philosophy of Religion and Comparative Religion', 4),
  ('311811', 'পবিত্র কুরআন ও হাদিসে বৈজ্ঞানিক ইঙ্গিত', 'Scientific Indications in the Holy Quran and Hadith', 4),
  ('311813', 'ইসলামের ইতিহাস (উমাইয়া ও আব্বাসীয় যুগ)', 'History of Islam (Umayyad and Abbasid Periods)', 4),
  ('311814', 'টার্ম পেপার', 'Term Paper', 2),
  ('311816', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211801', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('211803', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('211805', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('211807', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'islamic-studies', 'honours', 1, NULL, '2013-14', 'core'),
  ('221801', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('221803', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('221805', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('221807', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'islamic-studies', 'honours', 2, NULL, '2013-14', 'core'),
  ('231801', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231803', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231805', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231807', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231809', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231811', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231813', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('231815', 'islamic-studies', 'honours', 3, NULL, '2013-14', 'core'),
  ('241801', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241803', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241805', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241807', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241809', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241811', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241813', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241815', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241817', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('241818', 'islamic-studies', 'honours', 4, NULL, '2013-14', 'core'),
  ('311801', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311803', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311805', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311807', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311809', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311811', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311813', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311814', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311816', 'islamic-studies', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
