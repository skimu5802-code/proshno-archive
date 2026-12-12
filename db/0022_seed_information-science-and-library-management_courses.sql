-- =============================================================================
-- proshnoarchive.com  |  0022_seed_information-science-and-library-management_courses.sql  |  PostgreSQL 16+
-- তথ্যবিজ্ঞান ও গ্রন্থাগার ব্যবস্থাপনা (information-science-and-library-management) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty social-science (সমাজবিজ্ঞান অনুষদ) | code 3801 | slug information-science-and-library-management | name_bn তথ্যবিজ্ঞান ও গ্রন্থাগার ব্যবস্থাপনা
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('213801', 'গ্রন্থাগার ও তথ্যবিজ্ঞানের ভিত্তি', 'Foundations of Library and Information Science', 4),
  ('213803', 'শ্রেণীকরণ ও ক্যাটালগিংয়ের মৌলিক বিষয়', 'Basics of Classification and Cataloguing', 4),
  ('213805', 'কম্পিউটার ও যোগাযোগ প্রযুক্তি পরিচিতি', 'Introduction to Computer and Communication Technologies', 4),
  ('213807', 'গ্রন্থাগার ও তথ্যকেন্দ্র ব্যবস্থাপনা', 'Management of Library and Information Centre', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('223801', 'রেকর্ড ও আর্কাইভ ব্যবস্থাপনা', 'Records and Archives Management', 4),
  ('223803', 'তথ্যের উৎস ও সেবা', 'Information Sources and Services', 4),
  ('223805', 'তথ্য সম্পদ উন্নয়ন', 'Information Resources Development', 4),
  ('223807', 'তথ্য সম্পদ বিনিময়', 'Information Resource Sharing', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('233801', 'তথ্য নেটওয়ার্কিং ও সম্পদ বিনিময়', 'Information Networking and Resource Sharing', 4),
  ('233803', 'ডেটাবেজ ডিজাইন ও অ্যাপ্লিকেশন', 'Database Design and Application', 4),
  ('233805', 'ডকুমেন্টেশন', 'Documentation', 4),
  ('233807', 'আন্তর্জাতিক ও তুলনামূলক গ্রন্থাগারবিজ্ঞান', 'International and Comparative Librarianship', 4),
  ('233809', 'গবেষণা পদ্ধতি ও ব্যবহারকারী সমীক্ষা', 'Research Methodology and User Studies', 4),
  ('233811', 'গ্রন্থাগার ও তথ্যকেন্দ্রের স্বয়ংক্রিয়করণ', 'Automation of Library and Information Centres', 4),
  ('233813', 'সূচিকরণ ও সারসংক্ষেপণ', 'Indexing and Abstracting', 4),
  ('233815', 'তথ্য ও যোগাযোগ', 'Information and Communication', 4),
  ('243801', 'জ্ঞানের সংগঠন (শ্রেণীকরণ তত্ত্ব)', 'Organization of Knowledge (Classification Theory)', 4),
  ('243803', 'জ্ঞানের সংগঠন (ক্যাটালগিং তত্ত্ব)', 'Organization of Knowledge (Cataloguing Theory)', 4),
  ('243805', 'সিস্টেম বিশ্লেষণ ও নকশা', 'Systems Analysis and Design', 4),
  ('243807', 'নতুন প্রযুক্তি : তথ্য ব্যবস্থায় সাম্প্রতিক প্রবণতা', 'New Technologies: Current Trends in Information Systems', 4),
  ('243809', 'তথ্য উৎপাদন, বিপণন ও জনসংযোগ', 'Information Production, Marketing and Public Relation', 4),
  ('243811', 'তথ্য পুনরুদ্ধার কৌশল', 'Information Retrieval Techniques', 4),
  ('243813', 'উচ্চতর গ্রন্থপঞ্জি', 'Advanced Bibliography', 4),
  ('243814', 'জ্ঞানের সংগঠন (শ্রেণীকরণ ব্যবহারিক)', 'Organization of Knowledge (Classification Practical)', 3),
  ('243816', 'জ্ঞানের সংগঠন (ক্যাটালগিং ব্যবহারিক)', 'Organization of Knowledge (Cataloguing Practical)', 3),
  ('243820', 'গ্রন্থাগারে কম্পিউটার প্রয়োগ (ব্যবহারিক)', 'Computer Applications in Libraries (Practical)', 2),
  ('243822', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('313801', 'জ্ঞানের সংগঠন (উচ্চতর শ্রেণীকরণ-তত্ত্ব)', 'Organization of Knowledge (Advanced Classification-Theory)', 4),
  ('313803', 'জ্ঞানের সংগঠন (উচ্চতর ক্যাটালগিং-তত্ত্ব)', 'Organization of Knowledge (Advanced Cataloguing-Theory)', 4),
  ('313805', 'লাইব্রেরি সফটওয়্যার প্যাকেজ : নকশা ও প্রয়োগ', 'Library Software Packages: Design and Application', 4),
  ('313807', 'তথ্য ব্যবহার ও চাহিদা', 'Information Uses and Their Needs', 4),
  ('313809', 'গ্রন্থাগার ব্যবস্থা ও সেবা (পাবলিক লাইব্রেরি ব্যবস্থা)', 'Library Systems and Services (Public Library System)', 4),
  ('313811', 'গ্রন্থাগার ব্যবস্থা ও সেবা (একাডেমিক লাইব্রেরি ব্যবস্থা)', 'Library Systems and Services (Academic Library System)', 4),
  ('313813', 'গ্রন্থাগার ব্যবস্থা ও সেবা (বিশেষ ধরনের গ্রন্থাগার : গবেষণা ও কারিগরি গ্রন্থাগার ব্যবস্থা)', 'Library Systems and Services (Special Types of Library: Research and Technical Library System)', 4),
  ('313815', 'গ্রন্থাগার ব্যবস্থা ও সেবা (জাতীয় গ্রন্থাগার ব্যবস্থা)', 'Library Systems and Services (National Library System)', 4),
  ('313802', 'জ্ঞানের সংগঠন (উচ্চতর শ্রেণীকরণ-ব্যবহারিক)', 'Organization of Knowledge (Advanced Classification-Practical)', 2),
  ('313804', 'জ্ঞানের সংগঠন (উচ্চতর ক্যাটালগিং-ব্যবহারিক)', 'Organization of Knowledge (Advanced Cataloguing-Practical)', 2),
  ('313806', 'লাইব্রেরি সফটওয়্যার প্যাকেজ : নকশা ও প্রয়োগ-ব্যবহারিক', 'Library Software Packages: Design and Application-Practical', 2),
  ('313808', 'বিভিন্ন ধরনের গ্রন্থাগারে ইন্টার্নশিপ', 'Internship in Different Types of Libraries', 2),
  ('313810', 'টার্ম পেপার', 'Term Paper', 2),
  ('313812', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('213801', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'core'),
  ('213803', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'core'),
  ('213805', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'core'),
  ('213807', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'information-science-and-library-management', 'honours', 1, NULL, '2013-14', 'core'),
  ('223801', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'core'),
  ('223803', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'core'),
  ('223805', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'core'),
  ('223807', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'information-science-and-library-management', 'honours', 2, NULL, '2013-14', 'core'),
  ('233801', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233803', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233805', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233807', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233809', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233811', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233813', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('233815', 'information-science-and-library-management', 'honours', 3, NULL, '2013-14', 'core'),
  ('243801', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243803', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243805', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243807', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243809', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243811', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243813', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243814', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243816', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243820', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('243822', 'information-science-and-library-management', 'honours', 4, NULL, '2013-14', 'core'),
  ('313801', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313803', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313805', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313807', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313809', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313811', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313813', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313815', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('313802', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313804', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313806', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313808', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313810', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('313812', 'information-science-and-library-management', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
