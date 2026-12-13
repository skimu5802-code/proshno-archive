import { getPrisma } from "@/server/db/client";

/**
 * Published-only reads for the public question page (B3/A6) and the
 * download flow. Every query filters `status = 'published'` and
 * `deleted_at IS NULL` on the question, its course, the exam and files, so
 * an unpublished or soft-deleted question can never be viewed or served.
 */

const publishedQuestionWhere = {
  status: "published" as const,
  deletedAt: null,
  publishedAt: { not: null },
  courses: { deletedAt: null },
  exams: { deletedAt: null },
};

export function findPublishedQuestionBySlug(slug: string) {
  return getPrisma().question.findFirst({
    where: { slug, ...publishedQuestionWhere },
    select: {
      id: true,
      slug: true,
      variant: true,
      publishedAt: true,
      downloadCount: true,
      courses: {
        select: {
          id: true,
          code: true,
          codeNormalized: true,
          nameBn: true,
          nameEn: true,
          credit: true,
          courseOfferings: {
            where: { deletedAt: null, departments: { deletedAt: null, isActive: true } },
            orderBy: [{ departments: { sortOrder: "asc" } }, { departments: { nameBn: "asc" } }],
            select: {
              academicYear: true,
              semester: true,
              syllabusSession: true,
              departments: { select: { id: true, slug: true, nameBn: true, nameEn: true } },
              programs: { select: { slug: true, nameBn: true, nameEn: true } },
            },
          },
        },
      },
      exams: { select: { examYear: true, sessionLabel: true, kind: true } },
      questionFiles: {
        where: { deletedAt: null },
        select: { id: true, format: true, sizeBytes: true, mimeType: true },
      },
    },
  });
}

export function listSameCourseQuestions(input: { courseId: bigint; excludeQuestionId: bigint }) {
  return getPrisma().question.findMany({
    where: {
      courseId: input.courseId,
      id: { not: input.excludeQuestionId },
      ...publishedQuestionWhere,
    },
    orderBy: [{ exams: { examYear: "desc" } }, { exams: { sessionLabel: "desc" } }],
    select: {
      id: true,
      slug: true,
      variant: true,
      exams: { select: { examYear: true, sessionLabel: true, kind: true } },
      questionFiles: {
        where: { deletedAt: null },
        select: { format: true, sizeBytes: true },
      },
    },
  });
}

export function listSameYearCourses(input: {
  departmentId: bigint;
  academicYear: number;
  excludeCourseId: bigint;
  limit: number;
}) {
  return getPrisma().course.findMany({
    where: {
      id: { not: input.excludeCourseId },
      deletedAt: null,
      courseOfferings: {
        some: {
          departmentId: input.departmentId,
          academicYear: input.academicYear,
          deletedAt: null,
          departments: { deletedAt: null, isActive: true },
        },
      },
      questions: {
        some: { status: "published", deletedAt: null, exams: { deletedAt: null } },
      },
    },
    orderBy: [{ code: "asc" }],
    take: input.limit,
    select: { id: true, code: true, nameBn: true, nameEn: true },
  });
}

export function findDownloadableFile(input: {
  questionSlug: string;
  format: "pdf" | "docx" | "md";
}) {
  return getPrisma().question.findFirst({
    where: { slug: input.questionSlug, ...publishedQuestionWhere },
    select: {
      id: true,
      slug: true,
      status: true,
      deletedAt: true,
      courseId: true,
      courses: { select: { code: true, codeNormalized: true } },
      exams: { select: { examYear: true } },
      questionFiles: {
        where: { format: input.format, deletedAt: null },
        select: {
          id: true,
          format: true,
          storageKey: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          deletedAt: true,
        },
      },
    },
  });
}

export function createDownloadToken(input: {
  tokenHash: string;
  userId: bigint;
  questionFileId: bigint;
  format: "pdf" | "docx" | "md";
  expiresAt: Date;
}) {
  return getPrisma().downloadToken.create({ data: input });
}

export function findDownloadToken(tokenHash: string) {
  return getPrisma().downloadToken.findFirst({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      questionFileId: true,
      format: true,
      expiresAt: true,
      usedAt: true,
      questionFiles: {
        select: {
          id: true,
          format: true,
          storageKey: true,
          originalName: true,
          mimeType: true,
          questions: {
            select: {
              id: true,
              slug: true,
              status: true,
              deletedAt: true,
              courseId: true,
              courses: { select: { code: true, codeNormalized: true } },
              exams: { select: { examYear: true } },
            },
          },
        },
      },
    },
  });
}

export function markDownloadTokenUsed(id: bigint, at: Date) {
  return getPrisma().downloadToken.updateMany({
    where: { id, usedAt: null },
    data: { usedAt: at },
  });
}

export function createDownloadRecord(input: {
  userId: bigint;
  questionFileId: bigint;
  priceAtDownload: string;
}) {
  return getPrisma().download.create({
    data: {
      userId: input.userId,
      questionFileId: input.questionFileId,
      priceAtDownload: input.priceAtDownload,
    },
  });
}

export function countDownloadsSince(userId: bigint, since: Date) {
  return getPrisma().download.count({
    where: { userId, createdAt: { gte: since } },
  });
}
