-- =============================================================================
-- proshnoarchive.com  |  0014_seed_philosophy_courses.sql  |  PostgreSQL 16+
-- দর্শন (philosophy) NU course + offering seed. Owner-supplied data:
--   * syllabus 2013-14: BA Honours years 1-4 + one-year Masters (masters-final)
-- DEPARTMENT: faculty arts (কলা অনুষদ) | code 1701 | slug philosophy | name_bn দর্শন
--   (source of truth is db/0003_seed_departments.sql - do not edit it here)
-- Program slugs mapped to DB: honours, masters-final.
-- course_type: optional = student picks from "or" alternatives / groups in the
--   syllabus; everything else is core.
-- Idempotent: courses upsert by code_normalized, offerings by identity index.
-- =============================================================================

BEGIN;

-- Courses (one row per normalized code) ------------------------------------------
INSERT INTO courses (code, name_bn, name_en, credit) VALUES
  ('211701', 'দর্শনের সমস্যাবলি', 'Problems of Philosophy', 4),
  ('211703', 'পাশ্চাত্য দর্শনের ইতিহাস : প্রাচীন ও মধ্যযুগ', 'History of Western Philosophy: Ancient and Medieval', 4),
  ('211705', 'সাধারণ নীতিবিদ্যা', 'General Ethics', 4),
  ('211707', 'মনোবিজ্ঞান', 'Psychology', 4),
  ('212009', 'সমাজবিজ্ঞান পরিচিতি', 'Introducing Sociology', 4),
  ('212111', 'সমাজকর্ম পরিচিতি', 'Introduction to Social Work', 4),
  ('211909', 'রাষ্ট্রচিন্তা পরিচিতি', 'Introduction to Political Theory', 4),
  ('211501', 'স্বাধীন বাংলাদেশের অভ্যুদয়ের ইতিহাস', 'History of the Emergence of Independent Bangladesh', 4),
  ('221701', 'পাশ্চাত্য দর্শনের ইতিহাস : আধুনিক', 'History of Western Philosophy: Modern', 4),
  ('221703', 'মুসলিম দর্শন', 'Muslim Philosophy', 4),
  ('221705', 'ভারতীয় দর্শন : নাস্তিক সম্প্রদায়', 'Indian Philosophy: Atheistic School', 4),
  ('221707', 'সাধারণ যুক্তিবিদ্যা', 'General Logic', 4),
  ('222009', 'বাংলাদেশের সমাজবিজ্ঞান', 'Sociology of Bangladesh', 4),
  ('222115', 'বাংলাদেশের সমাজ ও সংস্কৃতি', 'Bangladesh Society and Culture', 4),
  ('221909', 'রাজনৈতিক সংগঠন এবং যুক্তরাজ্য ও যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা', 'Political Organisation and the Political System of UK and USA', 4),
  ('221109', 'ইংরেজি (আবশ্যিক)', 'English (Compulsory)', 0),
  ('231701', 'প্রাচীন দার্শনিক ক্লাসিক : প্লেটো ও অ্যারিস্টটল', 'Ancient Philosophical Classics: Plato and Aristotle', 4),
  ('231703', 'আধুনিক দার্শনিক ক্লাসিক : হিউম ও কান্ট', 'Modern Philosophical Classics: Hume and Kant', 4),
  ('231705', 'প্রতীকী যুক্তিবিদ্যা', 'Symbolic Logic', 4),
  ('231707', 'ইমানুয়েল কান্ট ও জে. এস. মিলের নৈতিক দর্শন', 'Moral Philosophy of Immanuel Kant and J.S. Mill', 4),
  ('231709', 'বাঙালির দর্শন : প্রাচীন ও মধ্যযুগ', 'Philosophy of the Bangalees: Ancient and Medieval', 4),
  ('231711', 'মুসলিম দার্শনিকগণ', 'Muslim Philosophers', 4),
  ('231713', 'ভারতীয় দর্শন : আস্তিক সম্প্রদায়', 'Indian Philosophy: Theistic School', 4),
  ('231715', 'শিক্ষাদর্শন', 'Philosophy of Education', 4),
  ('241701', 'সমকালীন পাশ্চাত্য দর্শন', 'Contemporary Western Philosophy', 4),
  ('241703', 'মার্কসীয় দর্শন', 'Marxist Philosophy', 4),
  ('241705', 'নন্দনতত্ত্ব', 'Aesthetics', 4),
  ('241707', 'রাজনৈতিক দর্শন : প্রাচীন ও মধ্যযুগ', 'Political Philosophy: Ancient and Medieval', 4),
  ('241709', 'বাঙালির দর্শন : আধুনিক ও সমকালীন', 'Philosophy of the Bangalees: Modern and Contemporary', 4),
  ('241711', 'মনোদর্শন', 'Philosophy of Mind', 4),
  ('241713', 'সমাজদার্শনিকগণ', 'Social Philosophers', 4),
  ('241715', 'অধিনীতিবিদ্যা', 'Meta Ethics', 4),
  ('241717', 'ধর্মদর্শন', 'Philosophy of Religion', 4),
  ('241718', 'মৌখিক পরীক্ষা', 'Viva-Voce', 4),
  ('311701', 'ভাষার দর্শন', 'Philosophy of Language', 4),
  ('311703', 'প্রপঞ্চবিদ্যা ও অস্তিত্ববাদ', 'Phenomenology and Existentialism', 4),
  ('311705', 'বার্ট্রান্ড রাসেল ও জি. ই. মুর-এর দর্শন', 'Philosophy of Bertrand Russell and G.E. Moore', 4),
  ('311707', 'প্রয়োগবাদ ও মানবতাবাদ', 'Pragmatism and Humanism', 4),
  ('311709', 'জ্ঞানতত্ত্ব ও অধিবিদ্যা', 'Epistemology and Metaphysics', 4),
  ('311711', 'দার্শনিক যুক্তিবিদ্যা', 'Philosophical Logic', 4),
  ('311713', 'আল-গাজালি ও ইবনে রুশদের দর্শন', 'Philosophy of Al-Ghazali and Ibn Rushd', 4),
  ('311715', 'সুফিবাদ', 'Sufism', 4),
  ('311717', 'সমকালীন মুসলিম চিন্তা', 'Contemporary Muslim Thought', 4),
  ('311719', 'বৌদ্ধ দর্শন', 'Buddhist Philosophy', 4),
  ('311721', 'বেদান্ত দর্শন', 'Vedanta Philosophy', 4),
  ('311723', 'সমকালীন ভারতীয় চিন্তা', 'Contemporary Indian Thought', 4),
  ('311725', 'বাঙালির দর্শন (আধুনিক ও সমকালীন)', 'Philosophy of the Bangalees (Modern and Contemporary)', 4),
  ('311727', 'তুলনামূলক ধর্মতত্ত্ব', 'Comparative Religion', 4),
  ('311729', 'সমকালীন রাজনৈতিক দর্শন', 'Contemporary Political Philosophy', 4),
  ('311730', 'টার্ম পেপার', 'Term Paper', 2),
  ('311732', 'মৌখিক পরীক্ষা', 'Viva-Voce', 2)
ON CONFLICT (code_normalized) WHERE deleted_at IS NULL DO UPDATE SET
  name_bn = EXCLUDED.name_bn,
  name_en = EXCLUDED.name_en,
  credit = EXCLUDED.credit;

-- Offerings (course x department x program x year x syllabus session) ------------
INSERT INTO course_offerings (course_id, department_id, program_id, academic_year, semester, syllabus_session, course_type)
SELECT c.id, d.id, p.id, v.academic_year::smallint, v.semester::smallint, v.syllabus_session, v.course_type::course_type
FROM (VALUES
  ('211701', 'philosophy', 'honours', 1, NULL, '2013-14', 'core'),
  ('211703', 'philosophy', 'honours', 1, NULL, '2013-14', 'core'),
  ('211705', 'philosophy', 'honours', 1, NULL, '2013-14', 'core'),
  ('211707', 'philosophy', 'honours', 1, NULL, '2013-14', 'core'),
  ('212009', 'philosophy', 'honours', 1, NULL, '2013-14', 'optional'),
  ('212111', 'philosophy', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211909', 'philosophy', 'honours', 1, NULL, '2013-14', 'optional'),
  ('211501', 'philosophy', 'honours', 1, NULL, '2013-14', 'core'),
  ('221701', 'philosophy', 'honours', 2, NULL, '2013-14', 'core'),
  ('221703', 'philosophy', 'honours', 2, NULL, '2013-14', 'core'),
  ('221705', 'philosophy', 'honours', 2, NULL, '2013-14', 'core'),
  ('221707', 'philosophy', 'honours', 2, NULL, '2013-14', 'core'),
  ('222009', 'philosophy', 'honours', 2, NULL, '2013-14', 'optional'),
  ('222115', 'philosophy', 'honours', 2, NULL, '2013-14', 'optional'),
  ('221909', 'philosophy', 'honours', 2, NULL, '2013-14', 'core'),
  ('221109', 'philosophy', 'honours', 2, NULL, '2013-14', 'core'),
  ('231701', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231703', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231705', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231707', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231709', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231711', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231713', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('231715', 'philosophy', 'honours', 3, NULL, '2013-14', 'core'),
  ('241701', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241703', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241705', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241707', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241709', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241711', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241713', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241715', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241717', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('241718', 'philosophy', 'honours', 4, NULL, '2013-14', 'core'),
  ('311701', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311703', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311705', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311707', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311709', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311711', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311713', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311715', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311717', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311719', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311721', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311723', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311725', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311727', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311729', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'optional'),
  ('311730', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'core'),
  ('311732', 'philosophy', 'masters-final', 1, NULL, '2013-14', 'core')
) AS v(course_code, department_slug, program_slug, academic_year, semester, syllabus_session, course_type)
JOIN courses c ON c.code = v.course_code AND c.deleted_at IS NULL
JOIN departments d ON d.slug = v.department_slug AND d.deleted_at IS NULL
JOIN programs p ON p.slug = v.program_slug AND p.deleted_at IS NULL
ON CONFLICT (course_id, department_id, program_id, (COALESCE(syllabus_session, ''))) WHERE deleted_at IS NULL DO NOTHING;

COMMIT;
