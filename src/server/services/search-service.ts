import { normalizeCourseCode, slugify } from "@/lib/course-code";
import { normalizeQuery } from "@/lib/format";
import { messages } from "@/lib/messages";
import { ValidationError } from "@/server/errors/app-error";
import * as searchRepo from "@/server/repositories/search-repository";
import { suggestionsQuerySchema } from "@/server/validators/search";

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
    searchRepo.searchCoursesForSuggestions({ term, codeNormalized }),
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
