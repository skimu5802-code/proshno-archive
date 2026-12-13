import { cacheLife, cacheTag } from "next/cache";
import { courseSlugFromCode } from "@/lib/course-code";
import { messages } from "@/lib/messages";
import { NotFoundError } from "@/server/errors/app-error";
import * as publicQuestions from "@/server/repositories/public-question-repository";

export type ExamKind = "regular" | "improvement" | "special";
export type QuestionFormat = "pdf" | "docx" | "md";

export interface QuestionFileInfo {
  format: QuestionFormat;
  sizeBytes: string | null;
}

export interface QuestionPageResult {
  question: {
    id: string;
    slug: string;
    variant: string;
    publishedAt: string | null;
    downloadCount: number;
    examYear: number;
    sessionLabel: string | null;
    examKind: ExamKind;
    files: QuestionFileInfo[];
    pdfSizeBytes: string | null;
  };
  course: {
    id: string;
    code: string;
    slug: string;
    nameBn: string | null;
    nameEn: string | null;
    credit: string | null;
  };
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
  departments: { slug: string; nameBn: string; nameEn: string }[];
  sameCourseQuestions: {
    slug: string;
    examYear: number;
    sessionLabel: string | null;
    examKind: ExamKind;
    variant: string;
    formats: QuestionFormat[];
    pdfSizeBytes: string | null;
  }[];
  sameYearCourses: {
    slug: string;
    code: string;
    nameBn: string | null;
    nameEn: string | null;
  }[];
  currentSlug: string;
}

async function getQuestionPageCached(slug: string): Promise<QuestionPageResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(`question:${slug}`);
  cacheTag("questions");

  const row = await publicQuestions.findPublishedQuestionBySlug(slug);
  if (!row) {
    throw new NotFoundError(messages.questionPage.notFoundTitle);
  }

  const courseSlug = courseSlugFromCode(row.courses.code);
  cacheTag(`course:${row.courses.codeNormalized ?? courseSlug}`);

  const primaryOffering = row.courses.courseOfferings[0] ?? null;
  const context: QuestionPageResult["context"] = primaryOffering
    ? {
        departmentSlug: primaryOffering.departments.slug,
        departmentNameBn: primaryOffering.departments.nameBn,
        departmentNameEn: primaryOffering.departments.nameEn,
        programSlug: primaryOffering.programs.slug,
        programNameBn: primaryOffering.programs.nameBn,
        programNameEn: primaryOffering.programs.nameEn,
        academicYear: primaryOffering.academicYear,
        semester: primaryOffering.semester,
        syllabusSession: primaryOffering.syllabusSession,
      }
    : null;

  const seenDepartments = new Set<string>();
  const departments: QuestionPageResult["departments"] = [];
  for (const offering of row.courses.courseOfferings) {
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

  const [sameCourseRows, sameYearRows] = await Promise.all([
    publicQuestions.listSameCourseQuestions({
      courseId: row.courses.id,
      excludeQuestionId: row.id,
    }),
    primaryOffering
      ? publicQuestions.listSameYearCourses({
          departmentId: primaryOffering.departments.id,
          academicYear: primaryOffering.academicYear,
          excludeCourseId: row.courses.id,
          limit: 6,
        })
      : Promise.resolve([]),
  ]);

  const files: QuestionFileInfo[] = row.questionFiles.map((file) => ({
    format: file.format,
    sizeBytes: file.sizeBytes.toString(),
  }));
  const pdf = files.find((file) => file.format === "pdf");

  return {
    question: {
      id: row.id.toString(),
      slug: row.slug,
      variant: row.variant,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      downloadCount: row.downloadCount,
      examYear: row.exams.examYear,
      sessionLabel: row.exams.sessionLabel,
      examKind: row.exams.kind,
      files,
      pdfSizeBytes: pdf ? pdf.sizeBytes : null,
    },
    course: {
      id: row.courses.id.toString(),
      code: row.courses.code,
      slug: courseSlug,
      nameBn: row.courses.nameBn,
      nameEn: row.courses.nameEn,
      credit: row.courses.credit !== null ? row.courses.credit.toString() : null,
    },
    context,
    departments,
    sameCourseQuestions: sameCourseRows.map((entry) => {
      const pdfFile = entry.questionFiles.find((file) => file.format === "pdf");
      return {
        slug: entry.slug,
        examYear: entry.exams.examYear,
        sessionLabel: entry.exams.sessionLabel,
        examKind: entry.exams.kind,
        variant: entry.variant,
        formats: entry.questionFiles.map((file) => file.format),
        pdfSizeBytes: pdfFile ? pdfFile.sizeBytes.toString() : null,
      };
    }),
    sameYearCourses: sameYearRows.map((entry) => ({
      slug: courseSlugFromCode(entry.code),
      code: entry.code,
      nameBn: entry.nameBn,
      nameEn: entry.nameEn,
    })),
    currentSlug: row.slug,
  };
}

/**
 * A6 /question/[slug]: published question only. Unpublished, soft-deleted
 * or missing questions throw NotFoundError and render the friendly 404.
 */
export async function getQuestionPage(slug: string): Promise<QuestionPageResult> {
  return getQuestionPageCached(slug);
}
