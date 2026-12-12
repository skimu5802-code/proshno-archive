-- =============================================================================
-- proshnoarchive.com  |  0013_seed_islamic-history-and-culture_courses.sql  |  PostgreSQL 16+
-- ইসলামের ইতিহাস ও সংস্কৃতি (islamic-history-and-culture) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1601 | slug islamic-history-and-culture | name_bn ইসলামের ইতিহাস ও সংস্কৃতি
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211601', 'মুসলমানদের ইতিহাস (৫৭০-৭৫০ : হযরত মুহাম্মদ (স.), খুলাফায়ে রাশেদীন ও উমাইয়া)', 'History of the Muslims (570-750, Prophet Muhammad (SM), Khulafa-i-Rashidun and the Umayyads)', 4),
  ('211603', 'মুসলমানদের ইতিহাস (৭৫০-১২৫৮ : আব্বাসীয় ও আঞ্চলিক রাজবংশসমূহ)', 'History of the Muslims (750-1258, The Abbasids and the Regional Dynasties)', 4),
  ('211605', 'স্পেনে মুসলমানদের ইতিহাস (৭১০-১৪৯২)', 'History of the Muslims in Spain (710-1492)', 4),
  ('211607', 'সিরিয়া, মিসর ও উত্তর আফ্রিকায় মুসলিম শাসনের ইতিহাস (ফাতেমীয়, আইয়ুবী ও মামলুক)', 'History of the Muslim Rule in Syria, Egypt and North Africa (Fatimids, Ayyubids and Mamluks)', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221601', 'ভারতে মুসলমানদের ইতিহাস (১৫২৬ খ্রি. পর্যন্ত)', 'History of the Muslims in India (up to 1526)', 4),
  ('221603', 'ভারতে মুসলমানদের ইতিহাস (১৫২৬-১৮৫৮)', 'History of the Muslims in India (1526-1858)', 4),
  ('221605', 'প্রাচীন বাংলার ইতিহাস (১২০৪ খ্রি. পর্যন্ত)', 'History of Ancient Bengal (up to 1204)', 4),
  ('221607', 'বাংলায় মুসলিম শাসনের ইতিহাস (১২০৪-১৭৫৭)', 'History of Muslim Rule in Bengal (1204-1757)', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231601', 'পারস্য ও মধ্য এশিয়ায় মুসলমানদের ইতিহাস (ত্রয়োদশ-অষ্টাদশ শতাব্দী)', 'History of the Muslims in Persia and Central Asia (13th-18th Century)', 4),
  ('231603', 'উসমানীয়দের ইতিহাস (১৯২৪ খ্রি. পর্যন্ত)', 'History of the Ottomans (up to 1924)', 4),
  ('231605', 'বাংলার ইতিহাস (১৭৫৭-১৯৪৭)', 'History of Bengal (1757-1947)', 4),
  ('231607', 'আধুনিক ইউরোপের ইতিহাস (১৭৮৯ থেকে)', 'History of Modern Europe (Since 1789)', 4),
  ('231609', 'সমকালীন বিশ্বে মুসলিম সংখ্যালঘু', 'Muslim Minorities in the Contemporary World', 4),
  ('231611', 'মুসলিম প্রশাসনের ইতিহাস (৫৭০-১২৫৮)', 'History of Muslim Administration (570-1258)', 4),
  ('231613', 'বিশ্ব সভ্যতার ইতিহাস', 'History of World Civilizations', 4),
  ('231615', 'ইসলামে ধর্মীয় নীতি, প্রতিষ্ঠান, সাহিত্য ও বিজ্ঞানের বিকাশ', 'Development of Religious Principles, Institutions, Literature and Science in Islam', 4),
  ('241601', 'মুসলিম ইতিহাসচর্চা (খিলাফত, সুলতানি ও মুঘল ভারত)', 'Muslim Historiography (Khilafat, Sultanat and Mughal India)', 4),
  ('241603', 'ইসলামে দর্শন ও ফিরকার বিকাশ', 'Development of Philosophy and Sects in Islam', 4),
  ('241605', 'মুসলিম শিল্পকলা ও চিত্রকলার বিকাশ', 'Development of Muslim Art and Painting', 4),
  ('241607', 'মুসলিম স্থাপত্য ও প্রত্নতত্ত্বের বিকাশ', 'Development of Muslim Architecture and Archeology', 4),
  ('241609', 'ভারতে মুসলিম প্রশাসনের ইতিহাস (সুলতানি ও মুঘল)', 'History of Muslim Administration in India (Sultanat and Mughal)', 4),
  ('241611', 'ইসলামের অর্থনৈতিক ইতিহাস', 'Economic History of Islam', 4),
  ('241613', 'দক্ষিণ-পূর্ব এশিয়ার মুসলমানদের ইতিহাস (১৮২৪ খ্রি. পর্যন্ত)', 'History of the Muslims of Southeast Asia (up to 1824)', 4),
  ('241615', 'আধুনিক মুসলিম রাষ্ট্রসমূহের ইতিহাস', 'History of the Modern Muslim States', 4),
  ('241617', '১৯৭১ সাল থেকে বাংলাদেশের রাজনৈতিক ইতিহাস', 'Political History of Bangladesh since 1971', 4),
  ('241618', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311601', 'ইসলামের সামাজিক ও অর্থনৈতিক ইতিহাস (১২৫৮ খ্রি. পর্যন্ত)', 'Social and Economic History of Islam up to 1258 AD', 4),
  ('311603', 'বাংলার সামাজিক, সাংস্কৃতিক ও অর্থনৈতিক ইতিহাস (১২০০-১৭৬৫)', 'Social, Cultural and Economic History of Bengal (1200-1765 AD)', 4),
  ('311605', 'মুসলিম ভারতের সামাজিক-সাংস্কৃতিক ও অর্থনৈতিক ইতিহাস (৭১২-১৭৬৫)', 'Socio-cultural and Economic History of Muslim India (712-1765)', 4),
  ('311607', 'তুরস্ক, ইরান ও আফগানিস্তানের ইতিহাস', 'History of Turkey, Iran and Afghanistan', 4),
  ('311609', 'আধুনিক মিসর ও উত্তর আফ্রিকার আরব রাষ্ট্রসমূহ', 'Modern Egypt and the Arab States in North Africa', 4),
  ('311611', 'পশ্চিম এশিয়ার আরব রাষ্ট্রসমূহের ইতিহাস', 'History of the Arab States in West Asia', 4),
  ('311613', 'দক্ষিণ এশিয়ায় মুসলমানদের ইতিহাস (১৭৬৫-১৯৭১)', 'History of the Muslims in South Asia (1765-1971)', 4),
  ('311615', 'মুসলিম আইন ও ফিকহের বিকাশ', 'Development of Muslim Law and Jurisprudence', 4),
  ('311617', 'মুসলিম দর্শন ও রাজনৈতিক চিন্তার ইতিহাস', 'History of Muslim Philosophy and Political Thoughts', 4),
  ('311619', 'দক্ষিণ এশিয়ার সামাজিক-সাংস্কৃতিক ও অর্থনৈতিক ইতিহাস (১৭৬৫-১৯৭১)', 'Socio-cultural and Economic History of South Asia (1765-1971)', 4),
  ('311621', 'আঞ্চলিক মুসলিম ইতিহাসচর্চার বিকাশ (খিলাফত ও সুলতানি)', 'Development of Regional Muslim Historiography (Khilafat and Sultanat)', 4),
  ('311623', 'পশ্চিম এশিয়ায় মুসলিম স্থাপত্যের ইতিহাস (১২৫৮ খ্রি. পর্যন্ত)', 'History of Muslim Architecture in West Asia (up to 1258)', 4),
  ('311625', 'দক্ষিণ এশিয়ায় মুসলিম স্থাপত্যের ইতিহাস', 'History of Muslim Architecture in South Asia', 4),
  ('311627', 'মুসলিম চিত্রকলা ও ক্ষুদ্র শিল্পের ইতিহাস', 'History of Muslim Painting and Minor Arts', 4),
  ('311629', 'পশ্চিম এশিয়া, ইউরোপ ও আফ্রিকায় মুসলিম স্থাপত্যের ইতিহাস (ত্রয়োদশ-অষ্টাদশ শতাব্দী)', 'History of Muslim Architecture in West Asia, Europe and Africa (13th-18th Century)', 4),
  ('311630', 'টার্ম পেপার', 'Term Paper', 2),
  ('311632', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211601', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'core'),
  ('211603', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'core'),
  ('211605', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'core'),
  ('211607', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'islamic-history-and-culture', 'honours', 1, NULL, '2013-14', 'core'),
  ('221601', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'core'),
  ('221603', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'core'),
  ('221605', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'core'),
  ('221607', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'islamic-history-and-culture', 'honours', 2, NULL, '2013-14', 'core'),
  ('231601', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231603', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231605', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231607', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231609', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231611', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231613', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('231615', 'islamic-history-and-culture', 'honours', 3, NULL, '2013-14', 'core'),
  ('241601', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241603', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241605', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241607', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241609', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241611', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241613', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241615', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241617', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('241618', 'islamic-history-and-culture', 'honours', 4, NULL, '2013-14', 'core'),
  ('311601', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311603', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311605', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311607', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311609', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311611', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311613', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311615', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311617', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311619', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311621', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311623', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311625', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311627', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311629', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311630', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311632', 'islamic-history-and-culture', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
