import { cacheLife, cacheTag } from "next/cache";
import { courseSlugFromCode, normalizeCourseCode, slugify } from "@/lib/course-code";
import { normalizeQuery } from "@/lib/format";
import { messages } from "@/lib/messages";
import { ValidationError } from "@/server/errors/app-error";
import * as searchRepo from "@/server/repositories/search-repository";
import * as homeRepo from "@/server/repositories/home-repository";
import {
  SEARCH_PAGE_SIZE,
  searchPageQuerySchema,
  suggestionsQuerySchema,
  type SearchPageQuery,
  type SearchSort,
} from "@/server/validators/search";

export interface CourseSuggestion {
  code: string;
  slug: string;
  nameBn: string | null;
  nameEn: string | null;
}

export interface DepartmentSuggestion {
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface QuestionSuggestion {
  slug: string;
  courseCode: string;
  courseNameBn: string | null;
  examYear: number;
  sessionLabel: string | null;
  departmentNameBn: string | null;
}

export interface SearchSuggestions {
  courses: CourseSuggestion[];
  departments: DepartmentSuggestion[];
  questions: QuestionSuggestion[];
}

/**
 * Search suggestions for the header/hero SearchField (UI_PLAN §6.1).
 * Published data only; each group is capped at 3 by the repository.
 */
export async function getSearchSuggestions(input: unknown): Promise<SearchSuggestions> {
  const parsed = suggestionsQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const term = normalizeQuery(parsed.data.q);
  const codeNormalized = normalizeCourseCode(term);

  const [courseRows, departmentRows, questionRows] = await Promise.all([
    searchRepo.searchCoursesFts({ term, codeNormalized }),
    searchRepo.searchDepartmentsForSuggestions(term),
    searchRepo.searchQuestionsForSuggestions({ term, codeNormalized }),
  ]);

  return {
    courses: courseRows.map((row) => ({
      code: row.code,
      slug: slugify(row.code),
      nameBn: row.nameBn,
      nameEn: row.nameEn,
    })),
    departments: departmentRows.map((row) => ({
      slug: row.slug,
      nameBn: row.nameBn,
      nameEn: row.nameEn,
    })),
    questions: questionRows.map((row) => ({
      slug: row.slug,
      courseCode: row.courses.code,
      courseNameBn: row.courses.nameBn,
      examYear: row.exams.examYear,
      sessionLabel: row.exams.sessionLabel,
      departmentNameBn: row.courses.courseOfferings[0]?.departments.nameBn ?? null,
    })),
  };
}

export interface SearchPageQuestionItem {
  id: string;
  slug: string;
  variant: string;
  courseCode: string;
  courseNameBn: string | null;
  courseNameEn: string | null;
  examYear: number;
  sessionLabel: string | null;
  examKind: "regular" | "improvement" | "special";
  publishedAt: string | null;
  formats: ("pdf" | "docx" | "md")[];
  pdfSizeBytes: string | null;
  programNameBn: string | null;
}

export interface SearchPageResult {
  query: SearchPageQuery;
  items: SearchPageQuestionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  exactCourse: {
    code: string;
    slug: string;
    nameBn: string | null;
    nameEn: string | null;
    credit: string | null;
    questionCount: number;
    latestExamYear: number | null;
  } | null;
  departments: { slug: string; nameBn: string; nameEn: string }[];
  programs: { slug: string; nameBn: string; nameEn: string }[];
  examYears: number[];
  popularCourses: { code: string; slug: string }[];
  activeDepartment: { slug: string; nameBn: string } | null;
  activeProgram: { slug: string; nameBn: string } | null;
}

export function parseSearchPageQuery(input: unknown): SearchPageQuery {
  const parsed = searchPageQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function getSearchPageCached(query: SearchPageQuery): Promise<SearchPageResult> {
  "use cache";
  cacheLife("hours");
  cacheTag("questions");
  cacheTag("courses");
  cacheTag("departments");

  const term = query.q ? normalizeQuery(query.q) : "";
  const codeNormalized = term ? normalizeCourseCode(term) : "";

  const [departmentRows, programRows, examRows] = await searchRepo.listSearchFilterOptions();

  let departmentId: bigint | undefined;
  let activeDepartment: SearchPageResult["activeDepartment"] = null;
  if (query.dept) {
    const found = departmentRows.find((row) => row.slug === query.dept);
    if (found) {
      departmentId = found.id;
      activeDepartment = { slug: found.slug, nameBn: found.nameBn };
    }
  }

  let programId: bigint | undefined;
  let activeProgram: SearchPageResult["activeProgram"] = null;
  if (query.program) {
    const found = programRows.find((row) => row.slug === query.program);
    if (found) {
      programId = found.id;
      activeProgram = { slug: found.slug, nameBn: found.nameBn };
    }
  }

  const filters: searchRepo.SearchQuestionFilters = {
    ...(departmentId !== undefined ? { departmentId } : {}),
    ...(programId !== undefined ? { programId } : {}),
    ...(query.year !== undefined ? { academicYear: query.year } : {}),
    ...(query.exam !== undefined ? { examYear: query.exam } : {}),
    ...(query.format !== undefined ? { format: query.format } : {}),
  };

  const sort: SearchSort = query.sort;
  const [questionRows, countRows, exactCourseRow, popularRows] = await Promise.all([
    searchRepo.listSearchQuestions({
      term,
      codeNormalized,
      filters,
      sort,
      page: query.page,
      pageSize: SEARCH_PAGE_SIZE,
    }),
    searchRepo.countSearchQuestions({ term, codeNormalized, filters }),
    term ? searchRepo.findExactCourse(codeNormalized) : Promise.resolve(null),
    homeRepo.listPopularCourses(6),
  ]);

  const total = countRows[0] ? Number(countRows[0].total) : 0;

  const items: SearchPageQuestionItem[] = questionRows.map((row) => {
    const formats: ("pdf" | "docx" | "md")[] = [];
    if (row.hasPdf) formats.push("pdf");
    if (row.hasDocx) formats.push("docx");
    if (row.hasMd) formats.push("md");
    return {
      id: row.id.toString(),
      slug: row.slug,
      variant: row.variant,
      courseCode: row.courseCode,
      courseNameBn: row.courseNameBn,
      courseNameEn: row.courseNameEn,
      examYear: row.examYear,
      sessionLabel: row.sessionLabel,
      examKind: row.examKind,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      formats,
      pdfSizeBytes: row.pdfSizeBytes !== null ? row.pdfSizeBytes.toString() : null,
      programNameBn: row.programNameBn,
    };
  });

  return {
    query,
    items,
    total,
    page: query.page,
    pageSize: SEARCH_PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE)),
    exactCourse: exactCourseRow
      ? {
          code: exactCourseRow.code,
          slug: courseSlugFromCode(exactCourseRow.code),
          nameBn: exactCourseRow.nameBn,
          nameEn: exactCourseRow.nameEn,
          credit: exactCourseRow.credit !== null ? exactCourseRow.credit.toString() : null,
          questionCount: exactCourseRow._count.questions,
          latestExamYear: exactCourseRow.questions[0]?.exams.examYear ?? null,
        }
      : null,
    departments: departmentRows.map((row) => ({
      slug: row.slug,
      nameBn: row.nameBn,
      nameEn: row.nameEn,
    })),
    programs: programRows.map((row) => ({
      slug: row.slug,
      nameBn: row.nameBn,
      nameEn: row.nameEn,
    })),
    examYears: examRows.map((row) => row.examYear),
    popularCourses: popularRows.map((row) => ({
      code: row.code,
      slug: courseSlugFromCode(row.code),
    })),
    activeDepartment,
    activeProgram,
  };
}

/**
 * A2 /search results: published-only questions with department/program/
 * year/exam/format filters and relevance/new/downloads sort — all in the
 * URL. An exact normalized-code match surfaces the course card on top.
 */
export async function getSearchPage(input: unknown): Promise<SearchPageResult> {
  const query = parseSearchPageQuery(input);
  return getSearchPageCached(query);
}
