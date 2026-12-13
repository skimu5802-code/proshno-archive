import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

const SUGGESTION_LIMIT = 3;

/**
 * FTS + trigram course match (UI_PLAN §6.1, DATABASE §5): exact normalized
 * code first, then `search_vector` FTS (`simple` config, ix_courses_search),
 * then trigram similarity on code/name (ix_courses_*_trgm). Published-only:
 * courses must have a published, non-deleted question.
 */
export function searchCoursesFts(input: { term: string; codeNormalized: string }) {
  const term = input.term.trim();
  const query = term.replace(/'/g, "''");
  return getPrisma().$queryRaw<SuggestionCourseRow[]>`
    SELECT c.id, c.code, c.code_normalized AS "codeNormalized", c.name_bn AS "nameBn", c.name_en AS "nameEn"
    FROM courses c
    WHERE c.deleted_at IS NULL
      AND EXISTS (
        SELECT 1 FROM questions q
        WHERE q.course_id = c.id AND q.status = 'published' AND q.deleted_at IS NULL
      )
      AND (
        c.code_normalized = ${input.codeNormalized}
        OR c.code ILIKE '%' || ${term} || '%'
        OR c.name_bn ILIKE '%' || ${term} || '%'
        OR c.name_en ILIKE '%' || ${term} || '%'
        OR c.search_vector @@ plainto_tsquery('simple', ${query})
        OR similarity(c.code, ${term}) > 0.2
        OR similarity(coalesce(c.name_bn, ''), ${term}) > 0.2
        OR similarity(coalesce(c.name_en, ''), ${term}) > 0.2
      )
    ORDER BY
      CASE WHEN c.code_normalized = ${input.codeNormalized} THEN 0 ELSE 1 END,
      ts_rank(c.search_vector, plainto_tsquery('simple', ${query})) DESC,
      GREATEST(similarity(c.code, ${term}), similarity(coalesce(c.name_bn, ''), ${term}), similarity(coalesce(c.name_en, ''), ${term})) DESC,
      c.code ASC
    LIMIT ${SUGGESTION_LIMIT}
  `;
}

export function searchDepartmentsFts(termRaw: string) {
  const term = termRaw.trim();
  return getPrisma().department.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      OR: [
        { nameBn: { contains: term, mode: "insensitive" } },
        { nameEn: { contains: term, mode: "insensitive" } },
        { code: { contains: term.toUpperCase() } },
        { slug: { contains: term.toLowerCase() } },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    take: SUGGESTION_LIMIT,
    select: { id: true, slug: true, nameBn: true, nameEn: true },
  });
}

export interface SuggestionCourseRow {
  id: bigint;
  code: string;
  codeNormalized: string | null;
  nameBn: string | null;
  nameEn: string | null;
}

export interface SuggestionDepartmentRow {
  id: bigint;
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface SearchQuestionFilters {
  departmentId?: bigint;
  programId?: bigint;
  academicYear?: number;
  examYear?: number;
  format?: "pdf" | "docx" | "md";
}

export interface SearchQuestionRow {
  id: bigint;
  slug: string;
  variant: string;
  publishedAt: Date | null;
  downloadCount: number;
  courseCode: string;
  courseNameBn: string | null;
  courseNameEn: string | null;
  examYear: number;
  sessionLabel: string | null;
  examKind: "regular" | "improvement" | "special";
  programNameBn: string | null;
  hasPdf: boolean;
  hasDocx: boolean;
  hasMd: boolean;
  pdfSizeBytes: bigint | null;
}

function buildSearchWhereClauses(filters: SearchQuestionFilters): Prisma.Sql[] {
  const clauses: Prisma.Sql[] = [
    Prisma.sql`q.status = 'published'`,
    Prisma.sql`q.deleted_at IS NULL`,
    Prisma.sql`c.deleted_at IS NULL`,
    Prisma.sql`e.deleted_at IS NULL`,
  ];
  if (filters.departmentId !== undefined) {
    clauses.push(Prisma.sql`EXISTS (
      SELECT 1 FROM course_offerings o
      WHERE o.course_id = c.id AND o.department_id = ${filters.departmentId} AND o.deleted_at IS NULL
    )`);
  }
  if (filters.programId !== undefined) {
    clauses.push(Prisma.sql`EXISTS (
      SELECT 1 FROM course_offerings o
      WHERE o.course_id = c.id AND o.program_id = ${filters.programId} AND o.deleted_at IS NULL
    )`);
  }
  if (filters.academicYear !== undefined) {
    clauses.push(Prisma.sql`EXISTS (
      SELECT 1 FROM course_offerings o
      WHERE o.course_id = c.id AND o.academic_year = ${filters.academicYear} AND o.deleted_at IS NULL
    )`);
  }
  if (filters.examYear !== undefined) {
    clauses.push(Prisma.sql`e.exam_year = ${filters.examYear}`);
  }
  if (filters.format === "docx") {
    clauses.push(Prisma.sql`EXISTS (
      SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'docx' AND f.deleted_at IS NULL
    )`);
  }
  if (filters.format === "md") {
    clauses.push(Prisma.sql`EXISTS (
      SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'md' AND f.deleted_at IS NULL
    )`);
  }
  return clauses;
}

/**
 * Results list with FTS/trgm relevance (or newest/downloads sort). One
 * query with joins — no N+1. Format sizes come from a lateral subquery.
 */
export function listSearchQuestions(input: {
  term: string;
  codeNormalized: string;
  filters: SearchQuestionFilters;
  sort: "relevance" | "new" | "downloads";
  page: number;
  pageSize: number;
}) {
  const term = input.term.trim();
  const queryText = term.replace(/'/g, "''");
  const offset = (input.page - 1) * input.pageSize;
  const whereClauses = buildSearchWhereClauses(input.filters);
  const termClause = term
    ? Prisma.sql`AND (
        c.code_normalized = ${input.codeNormalized}
        OR c.code ILIKE '%' || ${term} || '%'
        OR c.name_bn ILIKE '%' || ${term} || '%'
        OR c.name_en ILIKE '%' || ${term} || '%'
        OR c.search_vector @@ plainto_tsquery('simple', ${queryText})
        OR similarity(c.code, ${term}) > 0.15
        OR similarity(coalesce(c.name_bn, ''), ${term}) > 0.15
        OR similarity(coalesce(c.name_en, ''), ${term}) > 0.15
      )`
    : Prisma.empty;
  const orderBy =
    input.sort === "new"
      ? Prisma.sql`q.published_at DESC NULLS LAST, q.id DESC`
      : input.sort === "downloads"
        ? Prisma.sql`q.download_count DESC, q.published_at DESC NULLS LAST, q.id DESC`
        : term
          ? Prisma.sql`
              CASE WHEN c.code_normalized = ${input.codeNormalized} THEN 0 ELSE 1 END,
              ts_rank(c.search_vector, plainto_tsquery('simple', ${queryText})) DESC,
              GREATEST(similarity(c.code, ${term}), similarity(coalesce(c.name_bn, ''), ${term}), similarity(coalesce(c.name_en, ''), ${term})) DESC,
              q.published_at DESC NULLS LAST, q.id DESC`
          : Prisma.sql`q.published_at DESC NULLS LAST, q.id DESC`;

  return getPrisma().$queryRaw<SearchQuestionRow[]>`
    SELECT
      q.id, q.slug, q.variant, q.published_at AS "publishedAt", q.download_count AS "downloadCount",
      c.code AS "courseCode", c.name_bn AS "courseNameBn", c.name_en AS "courseNameEn",
      e.exam_year AS "examYear", e.session_label AS "sessionLabel", e.kind AS "examKind",
      (SELECT p.name_bn FROM course_offerings o JOIN programs p ON p.id = o.program_id AND p.deleted_at IS NULL
       WHERE o.course_id = c.id AND o.deleted_at IS NULL ORDER BY o.id ASC LIMIT 1) AS "programNameBn",
      EXISTS (SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'pdf' AND f.deleted_at IS NULL) AS "hasPdf",
      EXISTS (SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'docx' AND f.deleted_at IS NULL) AS "hasDocx",
      EXISTS (SELECT 1 FROM question_files f WHERE f.question_id = q.id AND f.format = 'md' AND f.deleted_at IS NULL) AS "hasMd",
      (SELECT f.size_bytes FROM question_files f WHERE f.question_id = q.id AND f.format = 'pdf' AND f.deleted_at IS NULL ORDER BY f.id ASC LIMIT 1) AS "pdfSizeBytes"
    FROM questions q
    JOIN courses c ON c.id = q.course_id
    JOIN exams e ON e.id = q.exam_id
    WHERE ${Prisma.join(whereClauses, " AND ")}
      ${termClause}
    ORDER BY ${orderBy}
    LIMIT ${input.pageSize} OFFSET ${offset}
  `;
}

export function countSearchQuestions(input: {
  term: string;
  codeNormalized: string;
  filters: SearchQuestionFilters;
}) {
  const term = input.term.trim();
  const queryText = term.replace(/'/g, "''");
  const whereClauses = buildSearchWhereClauses(input.filters);
  const termClause = term
    ? Prisma.sql`AND (
        c.code_normalized = ${input.codeNormalized}
        OR c.code ILIKE '%' || ${term} || '%'
        OR c.name_bn ILIKE '%' || ${term} || '%'
        OR c.name_en ILIKE '%' || ${term} || '%'
        OR c.search_vector @@ plainto_tsquery('simple', ${queryText})
        OR similarity(c.code, ${term}) > 0.15
        OR similarity(coalesce(c.name_bn, ''), ${term}) > 0.15
        OR similarity(coalesce(c.name_en, ''), ${term}) > 0.15
      )`
    : Prisma.empty;
  return getPrisma().$queryRaw<{ total: bigint }[]>`
    SELECT COUNT(*)::bigint AS total
    FROM questions q
    JOIN courses c ON c.id = q.course_id
    JOIN exams e ON e.id = q.exam_id
    WHERE ${Prisma.join(whereClauses, " AND ")}
      ${termClause}
  `;
}

export function findExactCourse(codeNormalized: string) {
  return getPrisma().course.findFirst({
    where: {
      codeNormalized,
      deletedAt: null,
      questions: { some: { status: "published", deletedAt: null } },
    },
    select: {
      id: true,
      code: true,
      nameBn: true,
      nameEn: true,
      credit: true,
      _count: {
        select: {
          questions: {
            where: { status: "published", deletedAt: null, exams: { deletedAt: null } },
          },
        },
      },
      questions: {
        where: { status: "published", deletedAt: null, exams: { deletedAt: null } },
        orderBy: [{ exams: { examYear: "desc" } }],
        take: 1,
        select: { exams: { select: { examYear: true } } },
      },
    },
  });
}

export function listSearchFilterOptions() {
  return Promise.all([
    getPrisma().department.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
      select: { id: true, slug: true, nameBn: true, nameEn: true },
    }),
    getPrisma().program.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
      select: { id: true, slug: true, nameBn: true, nameEn: true },
    }),
    getPrisma().exam.findMany({
      where: { deletedAt: null },
      distinct: ["examYear"],
      orderBy: [{ examYear: "desc" }],
      select: { examYear: true },
    }),
  ]);
}

export function findDepartmentIdBySlug(slug: string) {
  return getPrisma().department.findFirst({
    where: { slug, deletedAt: null, isActive: true },
    select: { id: true, slug: true, nameBn: true },
  });
}

export function findProgramIdBySlug(slug: string) {
  return getPrisma().program.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true, slug: true, nameBn: true },
  });
}

export interface SuggestionQuestionRow {
  id: bigint;
  slug: string;
  variant: string;
  courseCode: string;
  courseNameBn: string | null;
  examYear: number;
  sessionLabel: string | null;
  departmentNameBn: string | null;
}

/**
 * Course suggestions: exact normalized-code match first, then code/name
 * contains. Only courses that have at least one published question appear,
 * so a suggestion never leads to an empty course page.
 */
export function searchCoursesForSuggestions(input: { term: string; codeNormalized: string }) {
  const term = input.term.trim();
  return getPrisma().course.findMany({
    where: {
      deletedAt: null,
      questions: { some: { status: "published", deletedAt: null } },
      OR: [
        { codeNormalized: input.codeNormalized },
        { code: { contains: term, mode: "insensitive" } },
        { nameBn: { contains: term, mode: "insensitive" } },
        { nameEn: { contains: term, mode: "insensitive" } },
      ],
    },
    orderBy: [{ codeNormalized: "asc" }, { code: "asc" }],
    take: SUGGESTION_LIMIT,
    select: { id: true, code: true, codeNormalized: true, nameBn: true, nameEn: true },
  });
}

export function searchDepartmentsForSuggestions(term: string) {
  const value = term.trim();
  return getPrisma().department.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      OR: [
        { nameBn: { contains: value, mode: "insensitive" } },
        { nameEn: { contains: value, mode: "insensitive" } },
        { code: { contains: value.toUpperCase() } },
        { slug: { contains: value.toLowerCase() } },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    take: SUGGESTION_LIMIT,
    select: { id: true, slug: true, nameBn: true, nameEn: true },
  });
}

/** Published questions whose course matches the term, newest first. */
export function searchQuestionsForSuggestions(input: { term: string; codeNormalized: string }) {
  const term = input.term.trim();
  return getPrisma().question.findMany({
    where: {
      status: "published",
      deletedAt: null,
      publishedAt: { not: null },
      courses: {
        deletedAt: null,
        OR: [
          { codeNormalized: input.codeNormalized },
          { code: { contains: term, mode: "insensitive" } },
          { nameBn: { contains: term, mode: "insensitive" } },
          { nameEn: { contains: term, mode: "insensitive" } },
        ],
      },
      exams: { deletedAt: null },
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: SUGGESTION_LIMIT,
    select: {
      id: true,
      slug: true,
      variant: true,
      courses: {
        select: {
          code: true,
          nameBn: true,
          courseOfferings: {
            where: { deletedAt: null },
            select: { departments: { select: { nameBn: true } } },
            take: 1,
          },
        },
      },
      exams: { select: { examYear: true, sessionLabel: true } },
    },
  });
}
