import { cacheLife, cacheTag } from "next/cache";
import { courseSlugFromCode, courseSlugToNormalizedCode } from "@/lib/course-code";
import { messages } from "@/lib/messages";
import { NotFoundError, ValidationError } from "@/server/errors/app-error";
import * as catalog from "@/server/repositories/public-catalog-repository";
import {
  coursePageQuerySchema,
  type CoursePageQuery,
} from "@/server/validators/public-catalog";

export type ExamKind = "regular" | "improvement" | "special";
export type QuestionFormat = "pdf" | "docx" | "md";

export interface CourseQuestionRow {
  id: string;
  slug: string;
  variant: string;
  examYear: number;
  sessionLabel: string | null;
  examKind: ExamKind;
  formats: QuestionFormat[];
  /** PDF size in bytes as a string, null when there is no PDF file row. */
  pdfSizeBytes: string | null;
}

export interface CourseDepartmentLink {
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface AdjacentCourse {
  slug: string;
  code: string;
  nameBn: string | null;
  nameEn: string | null;
}

export interface CoursePageResult {
  canonicalSlug: string;
  course: {
    id: string;
    code: string;
    slug: string;
    nameBn: string | null;
    nameEn: string | null;
    credit: string | null;
  };
  departments: CourseDepartmentLink[];
  /** Distinct published exam years, newest first. */
  examYears: number[];
  selectedYear: number | null;
  questions: CourseQuestionRow[];
  relatedCourses: AdjacentCourse[];
  /** Primary department/program context for the aside; null when unlinked. */
  context: {
    departmentSlug: string;
    departmentNameBn: string;
    departmentNameEn: string;
    programSlug: string;
    programNameBn: string;
    programNameEn: string;
    academicYear: number;
    semester: number | null;
    syllabusSession: string | null;
  } | null;
}

export function parseCoursePageQuery(input: unknown): CoursePageQuery {
  const parsed = coursePageQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function getCoursePageCached(
  codeNormalized: string,
  selectedYear: number | undefined,
): Promise<CoursePageResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(`course:${codeNormalized}`);

  const course = await catalog.findPublicCourseByNormalizedCode(codeNormalized);
  if (!course) {
    throw new NotFoundError(messages.coursePage.notFoundTitle);
  }

  const courseId = course.id;
  const [yearRows, questionRows] = await Promise.all([
    catalog.listCourseExamYears(courseId),
    catalog.listPublishedQuestionsForCourse({ courseId, examYear: selectedYear }),
  ]);

  const examYears = [...new Set(yearRows.map((row) => row.exams.examYear))];
  const questions: CourseQuestionRow[] = questionRows.map((row) => {
    const pdf = row.questionFiles.find((file) => file.format === "pdf");
    return {
      id: row.id.toString(),
      slug: row.slug,
      variant: row.variant,
      examYear: row.exams.examYear,
      sessionLabel: row.exams.sessionLabel,
      examKind: row.exams.kind,
      formats: row.questionFiles.map((file) => file.format),
      pdfSizeBytes: pdf ? pdf.sizeBytes.toString() : null,
    };
  });

  const seenDepartments = new Set<string>();
  const departments: CourseDepartmentLink[] = [];
  for (const offering of course.courseOfferings) {
    const department = offering.departments;
    if (!seenDepartments.has(department.slug)) {
      seenDepartments.add(department.slug);
      departments.push({
        slug: department.slug,
        nameBn: department.nameBn,
        nameEn: department.nameEn,
      });
    }
  }

  const primaryOffering = course.courseOfferings[0] ?? null;
  let context: CoursePageResult["context"] = null;
  let relatedCourses: AdjacentCourse[] = [];
  if (primaryOffering) {
    context = {
      departmentSlug: primaryOffering.departments.slug,
      departmentNameBn: primaryOffering.departments.nameBn,
      departmentNameEn: primaryOffering.departments.nameEn,
      programSlug: primaryOffering.programs.slug,
      programNameBn: primaryOffering.programs.nameBn,
      programNameEn: primaryOffering.programs.nameEn,
      academicYear: primaryOffering.academicYear,
      semester: primaryOffering.semester,
      syllabusSession: primaryOffering.syllabusSession,
    };
    const adjacent = await catalog.listAdjacentCourses({
      departmentId: primaryOffering.departments.id,
      academicYear: primaryOffering.academicYear,
      excludeCourseId: courseId,
      limit: 6,
    });
    relatedCourses = adjacent.map((row) => ({
      slug: courseSlugFromCode(row.code),
      code: row.code,
      nameBn: row.nameBn,
      nameEn: row.nameEn,
    }));
  }

  return {
    canonicalSlug: courseSlugFromCode(course.code),
    course: {
      id: course.id.toString(),
      code: course.code,
      slug: courseSlugFromCode(course.code),
      nameBn: course.nameBn,
      nameEn: course.nameEn,
      credit: course.credit !== null ? course.credit.toString() : null,
    },
    departments,
    examYears,
    selectedYear: selectedYear ?? null,
    questions,
    relatedCourses,
    context,
  };
}

/**
 * A5 /course/[code]: course header, published questions grouped by exam
 * year (optionally filtered with ?year=) and links to the departments that
 * offer the course. Unpublished or soft-deleted questions never appear.
 */
export async function getCoursePage(
  slug: string,
  input?: unknown,
): Promise<CoursePageResult> {
  const query = input === undefined ? {} : parseCoursePageQuery(input);
  const codeNormalized = courseSlugToNormalizedCode(slug);
  if (!codeNormalized) {
    throw new NotFoundError(messages.coursePage.notFoundTitle);
  }
  return getCoursePageCached(codeNormalized, query.year);
}
