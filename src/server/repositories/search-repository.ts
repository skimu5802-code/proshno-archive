import { getPrisma } from "@/server/db/client";

const SUGGESTION_LIMIT = 3;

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
export function searchCoursesForSuggestions(input: {
  term: string;
  codeNormalized: string;
}) {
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
export function searchQuestionsForSuggestions(input: {
  term: string;
  codeNormalized: string;
}) {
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
