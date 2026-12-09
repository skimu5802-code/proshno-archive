-- =============================================================================
-- proshnoarchive.com  |  0003_seed_departments.sql  |  PostgreSQL 16+
-- NU faculty/department seed (owner-supplied list). Safe to re-run.
-- Groups from the source list map to faculties; codes map to departments.code.
-- =============================================================================

BEGIN;

INSERT INTO faculties (slug, name_bn, name_en, sort_order) VALUES
  ('arts', 'কলা অনুষদ', 'Arts', 1),
  ('social-science', 'সমাজবিজ্ঞান অনুষদ', 'Social Science', 2),
  ('business-studies', 'ব্যবসা অধ্যয়ন অনুষদ', 'Business Studies', 3),
  ('science', 'বিজ্ঞান অনুষদ', 'Science', 4),
  ('life-earth-science', 'জীব ও ভূ-বিজ্ঞান অনুষদ', 'Life & Earth Science', 5)
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  sort_order = EXCLUDED.sort_order;

INSERT INTO departments (faculty_id, code, slug, name_bn, name_en, sort_order)
SELECT f.id, v.code, v.slug, v.name_bn, v.name_en, v.sort_order
FROM (VALUES
  ('arts', '1001', 'bangla', 'বাংলা', 'Bangla', 1),
  ('arts', '1101', 'english', 'ইংরেজি', 'English', 2),
  ('arts', '1201', 'arabic', 'আরবি', 'Arabic', 3),
  ('arts', '1301', 'sanskrit', 'সংস্কৃত', 'Sanskrit', 4),
  ('arts', '1401', 'pali', 'পালি', 'Pali', 5),
  ('arts', '1501', 'history', 'ইতিহাস', 'History', 6),
  ('arts', '1601', 'islamic-history-and-culture', 'ইসলামের ইতিহাস ও সংস্কৃতি', 'Islamic History and Culture', 7),
  ('arts', '1701', 'philosophy', 'দর্শন', 'Philosophy', 8),
  ('arts', '1801', 'islamic-studies', 'ইসলামিক স্টাডিজ', 'Islamic Studies', 9),
  ('arts', '3901', 'education', 'শিক্ষা', 'Education', 10),
  ('arts', '4501', 'music', 'সংগীত', 'Music', 11),
  ('social-science', '1901', 'political-science', 'রাষ্ট্রবিজ্ঞান', 'Political Science', 12),
  ('social-science', '2001', 'sociology', 'সমাজবিজ্ঞান', 'Sociology', 13),
  ('social-science', '2101', 'social-work', 'সমাজকর্ম', 'Social Work', 14),
  ('social-science', '2201', 'economics', 'অর্থনীতি', 'Economics', 15),
  ('social-science', '3801', 'information-science-and-library-management', 'তথ্যবিজ্ঞান ও গ্রন্থাগার ব্যবস্থাপনা', 'Information Science & Library Management', 16),
  ('social-science', '4001', 'anthropology', 'নৃবিজ্ঞান', 'Anthropology', 17),
  ('social-science', '4101', 'public-administration', 'লোকপ্রশাসন', 'Public Administration', 18),
  ('business-studies', '2301', 'marketing', 'মার্কেটিং', 'Marketing', 19),
  ('business-studies', '2401', 'finance-and-banking', 'ফিন্যান্স এন্ড ব্যাংকিং', 'Finance and Banking', 20),
  ('business-studies', '2501', 'accounting-and-information-systems', 'হিসাববিজ্ঞান', 'Accounting and Information Systems', 21),
  ('business-studies', '2601', 'management-studies', 'ব্যবস্থাপনা', 'Management Studies', 22),
  ('business-studies', '4601', 'tourism-and-hospitality-management', 'ট্যুরিজম অ্যান্ড হসপিটালিটি ম্যানেজমেন্ট', 'Tourism and Hospitality Management', 23),
  ('science', '2701', 'physics', 'পদার্থবিজ্ঞান', 'Physics', 24),
  ('science', '2801', 'chemistry', 'রসায়ন', 'Chemistry', 25),
  ('science', '3601', 'statistics', 'পরিসংখ্যান', 'Statistics', 26),
  ('science', '3701', 'mathematics', 'গণিত', 'Mathematics', 27),
  ('science', '4201', 'computer-science', 'কম্পিউটার সায়েন্স', 'Computer Science', 28),
  ('life-earth-science', '2901', 'biochemistry-and-molecular-biology', 'প্রাণরসায়ন ও অণুপ্রাণ বিজ্ঞান', 'Biochemistry and Molecular Biology', 29),
  ('life-earth-science', '3001', 'botany', 'উদ্ভিদবিজ্ঞান', 'Botany', 30),
  ('life-earth-science', '3101', 'zoology', 'প্রাণিবিদ্যা', 'Zoology', 31),
  ('life-earth-science', '3201', 'geography-and-environmental-studies', 'ভূগোল ও পরিবেশ', 'Geography & Environmental Studies', 32),
  ('life-earth-science', '3301', 'soil-science', 'মৃত্তিকাবিজ্ঞান', 'Soil Science', 33),
  ('life-earth-science', '3401', 'psychology', 'মনোবিজ্ঞান', 'Psychology', 34),
  ('life-earth-science', '3501', 'home-economics', 'গার্হস্থ্য অর্থনীতি', 'Home Economics', 35),
  ('life-earth-science', '4401', 'environmental-science', 'পরিবেশ বিজ্ঞান', 'Environmental Science', 36)
) AS v(faculty_slug, code, slug, name_bn, name_en, sort_order)
JOIN faculties f ON f.slug = v.faculty_slug AND f.deleted_at IS NULL
ON CONFLICT (code) WHERE deleted_at IS NULL DO UPDATE SET
  faculty_id = EXCLUDED.faculty_id,
  slug = EXCLUDED.slug,
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  sort_order = EXCLUDED.sort_order;

COMMIT;
