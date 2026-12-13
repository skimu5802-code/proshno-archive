import { cacheLife, cacheTag } from "next/cache";
import { courseSlugFromCode } from "@/lib/course-code";
import { messages } from "@/lib/messages";
import { NotFoundError, ValidationError } from "@/server/errors/app-error";
import * as departments from "@/server/repositories/department-repository";
import * as catalog from "@/server/repositories/public-catalog-repository";
import {
  POPULAR_COURSE_LIMIT,
  PROGRAM_YEAR_PAGE_SIZE,
  departmentPageQuerySchema,
  programYearQuerySchema,
  type DepartmentPageQuery,
  type ProgramYearQuery,
} from "@/server/validators/public-catalog";

export interface PopularDepartment {
  slug: string;
  nameBn: string;
  nameEn: string;
}

/** Top active departments for the 404 page (first 6 by sort order). */
export async function getPopularDepartments(limit = 6): Promise<PopularDepartment[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("departments");

  const rows = await departments.listActiveDepartments();
  return rows.slice(0, limit).map((row) => ({
    slug: row.slug,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
  }));
}

export interface DepartmentProgram {
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface DepartmentYearSummary {
  year: number;
  courseCount: number;
  questionCount: number;
}

export interface PopularCourseRow {
  code: string;
  slug: string;
  nameBn: string | null;
  nameEn: string | null;
  questionCount: number;
}

export interface DepartmentPageResult {
  department: {
    slug: string;
    code: string;
    nameBn: string;
    nameEn: string;
    faculty: { nameBn: string; nameEn: string; sortOrder: number } | null;
  };
  courseCount: number;
  questionCount: number;
  programs: DepartmentProgram[];
  activeProgram: DepartmentProgram | null;
  years: DepartmentYearSummary[];
  popularCourses: PopularCourseRow[];
}

export function parseDepartmentPageQuery(input: unknown): DepartmentPageQuery {
  const parsed = departmentPageQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function getDepartmentPageCached(
  slug: string,
  requestedProgramSlug: string | undefined,
): Promise<DepartmentPageResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(`department:${slug}`);

  const department = await catalog.findPublicDepartmentBySlug(slug);
  if (!department) {
    throw new NotFoundError(messages.departmentPage.notFoundTitle);
  }

  const [programRows, questionCount, courseCount, popularRows] = await Promise.all([
    catalog.listDepartmentPrograms(department.id),
    catalog.countPublishedQuestionsForDepartmentOfferings(department.id),
    catalog.countCoursesForDepartment(department.id),
    catalog.listPopularCoursesForDepartment({
      departmentId: department.id,
      limit: POPULAR_COURSE_LIMIT,
    }),
  ]);

  const programs: DepartmentProgram[] = programRows.map((row) => ({
    slug: row.slug,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
  }));
  const activeProgram =
    (requestedProgramSlug
      ? programs.find((program) => program.slug === requestedProgramSlug)
      : undefined) ??
    programs[0] ??
    null;

  const years: DepartmentYearSummary[] = [];
  if (activeProgram) {
    const offeringRows = await catalog.listDepartmentProgramYears({
      departmentId: department.id,
      programSlug: activeProgram.slug,
    });
    const byYear = new Map<number, { courseIds: Set<bigint>; questionCount: number }>();
    for (const row of offeringRows) {
      const entry = byYear.get(row.academicYear) ?? {
        courseIds: new Set<bigint>(),
        questionCount: 0,
      };
      entry.courseIds.add(row.courses.id);
      entry.questionCount += row.courses.questions.length;
      byYear.set(row.academicYear, entry);
    }
    for (const [year, entry] of [...byYear.entries()].sort((a, b) => a[0] - b[0])) {
      years.push({ year, courseCount: entry.courseIds.size, questionCount: entry.questionCount });
    }
  }

  const popularCourses: PopularCourseRow[] = popularRows
    .filter((row) => row._count.questions > 0)
    .map((row) => ({
      code: row.code,
      slug: courseSlugFromCode(row.code),
      nameBn: row.nameBn,
      nameEn: row.nameEn,
      questionCount: row._count.questions,
    }));

  return {
    department: {
      slug: department.slug,
      code: department.code,
      nameBn: department.nameBn,
      nameEn: department.nameEn,
      faculty: department.faculties
        ? {
            nameBn: department.faculties.nameBn,
            nameEn: department.faculties.nameEn,
            sortOrder: department.faculties.sortOrder,
          }
        : null,
    },
    courseCount,
    questionCount,
    programs,
    activeProgram,
    years,
    popularCourses,
  };
}

/**
 * A3 /department/[slug]: public (active, non-deleted) department with
 * program tabs, per-year counts and popular courses. Only published,
 * non-deleted questions are ever counted or listed.
 */
export async function getDepartmentPage(
  slug: string,
  input?: unknown,
): Promise<DepartmentPageResult> {
  const query = input === undefined ? {} : parseDepartmentPageQuery(input);
  return getDepartmentPageCached(slug, query.program);
}

export interface ProgramYearCourse {
  code: string;
  slug: string;
  nameBn: string | null;
  nameEn: string | null;
  credit: string | null;
  semester: number | null;
  questionCount: number;
  latestExamYear: number | null;
}

export interface ProgramYearResult {
  department: { slug: string; nameBn: string; nameEn: string };
  program: { slug: string; nameBn: string; nameEn: string };
  year: number;
  courses: ProgramYearCourse[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  semesters: number[];
  query: ProgramYearQuery;
}

export function parseProgramYearQuery(input: unknown): ProgramYearQuery {
  const parsed = programYearQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function getProgramYearCached(
  departmentSlug: string,
  programSlug: string,
  year: number,
  query: ProgramYearQuery,
): Promise<ProgramYearResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(`department:${departmentSlug}`);
  cacheTag(`program:${programSlug}`);

  const department = await catalog.findPublicDepartmentBySlug(departmentSlug);
  if (!department) {
    throw new NotFoundError(messages.programYearPage.notFoundTitle);
  }

  const programRow = await catalog.findPublicProgram(department.id, programSlug);
  if (!programRow) {
    throw new NotFoundError(messages.programYearPage.notFoundTitle);
  }

  const [[courseRows, total], semesterRows] = await Promise.all([
    catalog.listProgramYearCourses({
      departmentId: department.id,
      programSlug,
      academicYear: year,
      search: query.q,
      semester: query.semester,
      sort: query.sort,
      page: query.page,
      pageSize: PROGRAM_YEAR_PAGE_SIZE,
    }),
    catalog.listProgramYearSemesters({
      departmentId: department.id,
      programSlug,
      academicYear: year,
    }),
  ]);

  const courses: ProgramYearCourse[] = courseRows.map((row) => {
    const years = row.questions.map((question) => question.exams.examYear);
    return {
      code: row.code,
      slug: courseSlugFromCode(row.code),
      nameBn: row.nameBn,
      nameEn: row.nameEn,
      credit: row.credit !== null ? row.credit.toString() : null,
      semester: row.courseOfferings[0]?.semester ?? null,
      questionCount: row.questions.length,
      latestExamYear: years.length > 0 ? Math.max(...years) : null,
    };
  });

  return {
    department: {
      slug: department.slug,
      nameBn: department.nameBn,
      nameEn: department.nameEn,
    },
    program: {
      slug: programRow.programs.slug,
      nameBn: programRow.programs.nameBn,
      nameEn: programRow.programs.nameEn,
    },
    year,
    courses,
    total,
    page: query.page,
    pageSize: PROGRAM_YEAR_PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PROGRAM_YEAR_PAGE_SIZE)),
    semesters: [
      ...new Set(
        semesterRows
          .map((row) => row.semester)
          .filter((value): value is number => value !== null),
      ),
    ].sort((a, b) => a - b),
    query,
  };
}

/**
 * A4 /department/[slug]/[program]/[year]: courses of one program-year with
 * in-page search, semester filter and sort — all in the URL. Every
 * non-deleted course with an offering is listed (question counts stay
 * published-only), so a course without questions shows "০টি প্রশ্ন".
 */
export async function getProgramYearPage(
  departmentSlug: string,
  programSlug: string,
  year: number,
  input?: unknown,
): Promise<ProgramYearResult> {
  const query = parseProgramYearQuery(input ?? {});
  return getProgramYearCached(departmentSlug, programSlug, year, query);
}
