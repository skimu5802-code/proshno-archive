import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

const questionSelect = {
  id: true,
  courseId: true,
  examId: true,
  variant: true,
  slug: true,
  status: true,
  uploadedBy: true,
  reviewedBy: true,
  reviewedAt: true,
  reviewNote: true,
  publishedAt: true,
  downloadCount: true,
  createdAt: true,
  updatedAt: true,
  courses: { select: { id: true, code: true, nameBn: true, nameEn: true } },
  exams: { select: { id: true, examYear: true, sessionLabel: true, kind: true } },
  questionFiles: {
    where: { deletedAt: null },
    select: {
      id: true,
      format: true,
      storageKey: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      sha256: true,
      uploadedBy: true,
      createdAt: true,
    },
  },
} as const;

export function findQuestionById(id: bigint) {
  return getPrisma().question.findFirst({
    where: { id, deletedAt: null },
    select: questionSelect,
  });
}

/** Identity uniqueness: (courseId, examId, variant) among non-deleted rows. */
export function findQuestionByIdentity(courseId: bigint, examId: bigint, variant: string) {
  return getPrisma().question.findFirst({
    where: { courseId, examId, variant, deletedAt: null },
    select: { id: true, slug: true, status: true },
  });
}

export function findQuestionBySlug(slug: string) {
  return getPrisma().question.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true },
  });
}

export function findFileByHash(sha256: string) {
  return getPrisma().questionFile.findFirst({
    where: { sha256, deletedAt: null },
    select: {
      id: true,
      questionId: true,
      format: true,
      storageKey: true,
      originalName: true,
      sha256: true,
      questions: { select: { slug: true } },
    },
  });
}

export function findFileByQuestionAndFormat(questionId: bigint, format: "pdf" | "docx" | "md") {
  return getPrisma().questionFile.findFirst({
    where: { questionId, format, deletedAt: null },
    select: { id: true, storageKey: true, sha256: true },
  });
}

export function createQuestion(
  tx: Prisma.TransactionClient,
  data: {
    courseId: bigint;
    examId: bigint;
    variant: string;
    slug: string;
    uploadedBy: bigint;
  },
) {
  return tx.question.create({ data, select: questionSelect });
}

export function updateQuestion(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    courseId?: bigint;
    examId?: bigint;
    variant?: string;
    status?: "draft" | "in_review" | "published" | "rejected" | "unpublished";
    publishedAt?: Date | null;
  },
) {
  return tx.question.update({ where: { id }, data, select: questionSelect });
}

export function createQuestionFile(
  tx: Prisma.TransactionClient,
  data: {
    questionId: bigint;
    format: "pdf" | "docx" | "md";
    storageKey: string;
    originalName: string;
    mimeType: string;
    sizeBytes: bigint;
    sha256: string;
    uploadedBy: bigint;
  },
) {
  return tx.questionFile.create({ data });
}

/** Replace-in-place: same row, new storage key (CONVENTIONS §6). */
export function replaceQuestionFile(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    storageKey: string;
    originalName: string;
    mimeType: string;
    sizeBytes: bigint;
    sha256: string;
    uploadedBy: bigint;
  },
) {
  return tx.questionFile.update({ where: { id }, data });
}

export function softDeleteQuestionFile(tx: Prisma.TransactionClient, id: bigint, at: Date) {
  return tx.questionFile.update({ where: { id }, data: { deletedAt: at } });
}

export function findExamByIdentity(
  examYear: number,
  sessionLabel: string | null,
  kind: "regular" | "improvement" | "special",
) {
  return getPrisma().exam.findFirst({
    where: { examYear, sessionLabel, kind, deletedAt: null },
    select: { id: true },
  });
}

export function createExam(
  tx: Prisma.TransactionClient,
  data: {
    examYear: number;
    sessionLabel: string | null;
    kind: "regular" | "improvement" | "special";
  },
) {
  return tx.exam.create({ data });
}

export function listRecentExams(limit: number) {
  return getPrisma().exam.findMany({
    where: { deletedAt: null },
    orderBy: [{ examYear: "desc" }, { sessionLabel: "desc" }],
    take: limit,
    select: { id: true, examYear: true, sessionLabel: true, kind: true },
  });
}

const publicQuestionSelect = {
  id: true,
  slug: true,
  variant: true,
  publishedAt: true,
  courses: {
    select: {
      id: true,
      code: true,
      nameBn: true,
      nameEn: true,
      courseOfferings: {
        where: { deletedAt: null },
        select: {
          programs: { select: { id: true, slug: true, nameBn: true } },
        },
        take: 1,
      },
    },
  },
  exams: { select: { examYear: true, sessionLabel: true, kind: true } },
  questionFiles: {
    where: { deletedAt: null },
    select: { format: true, sizeBytes: true },
  },
} as const;

function publicQuestionWhere(programId?: bigint): Prisma.QuestionWhereInput {
  return {
    status: "published",
    deletedAt: null,
    publishedAt: { not: null },
    courses: { deletedAt: null },
    exams: { deletedAt: null },
    ...(programId
      ? {
          courses: {
            deletedAt: null,
            courseOfferings: { some: { programId, deletedAt: null } },
          },
        }
      : {}),
  };
}

/** Published questions newest first (A7 /recent), served by ix_questions_published_at. */
export function listRecentPublishedQuestions(input: {
  programId?: bigint;
  page: number;
  pageSize: number;
}) {
  return getPrisma().question.findMany({
    where: publicQuestionWhere(input.programId),
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    skip: (input.page - 1) * input.pageSize,
    take: input.pageSize,
    select: publicQuestionSelect,
  });
}

export function countRecentPublishedQuestions(programId?: bigint) {
  return getPrisma().question.count({ where: publicQuestionWhere(programId) });
}

export function findProgramIdBySlug(slug: string) {
  return getPrisma().program.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true, slug: true, nameBn: true },
  });
}

/** Manager scoping: courses offered in the manager's assigned departments. */
export function listManagerDepartmentIds(userId: bigint) {
  return getPrisma().managerDepartment.findMany({
    where: { userId },
    select: { departmentId: true },
  });
}

const reviewQueueSelect = {
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  courses: { select: { id: true, code: true, nameBn: true, nameEn: true } },
  exams: { select: { id: true, examYear: true, sessionLabel: true, kind: true } },
  uploadedByUser: {
    select: {
      id: true,
      name: true,
      departments: { select: { id: true, nameBn: true, slug: true } },
    },
  },
} as const;

/** Review queue (A7): in_review oldest first, served by ix_questions_status_created. */
export function listReviewQueue(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  return Promise.all([
    getPrisma().question.findMany({
      where: { status: "in_review", deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip,
      take: pageSize,
      select: reviewQueueSelect,
    }),
    getPrisma().question.count({ where: { status: "in_review", deletedAt: null } }),
  ]);
}

export function findReviewNeighbors(id: bigint) {
  return Promise.all([
    getPrisma().question.findFirst({
      where: { status: "in_review", deletedAt: null, id: { lt: id } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true },
    }),
    getPrisma().question.findFirst({
      where: { status: "in_review", deletedAt: null, id: { gt: id } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true },
    }),
  ]);
}

export function updateQuestionReview(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    status: "published" | "rejected" | "unpublished";
    reviewedBy: bigint;
    reviewedAt: Date;
    reviewNote?: string | null;
    publishedAt?: Date | null;
  },
) {
  return tx.question.update({ where: { id }, data, select: questionSelect });
}

export interface AdminQuestionListFilters {
  search: string;
  statuses?: ("draft" | "in_review" | "published" | "rejected" | "unpublished")[];
  departmentId?: bigint;
  programId?: bigint;
  examYear?: number;
  uploaderId?: bigint;
  courseId?: bigint;
  /** Manager scoping: restrict to questions uploaded by this user. */
  uploadedBy?: bigint;
  /** Manager scoping: restrict to courses offered in these departments. */
  departmentIds?: bigint[];
  page: number;
  pageSize: number;
}

const adminQuestionListSelect = {
  id: true,
  status: true,
  variant: true,
  slug: true,
  downloadCount: true,
  createdAt: true,
  courses: { select: { id: true, code: true, nameBn: true, nameEn: true } },
  exams: { select: { id: true, examYear: true, sessionLabel: true, kind: true } },
  uploadedByUser: {
    select: {
      id: true,
      name: true,
      departments: { select: { id: true, nameBn: true, slug: true } },
    },
  },
  questionFiles: {
    where: { deletedAt: null },
    select: { id: true, format: true, originalName: true, sizeBytes: true },
  },
} as const;

function buildAdminQuestionWhere(filters: AdminQuestionListFilters): Prisma.QuestionWhereInput {
  const term = filters.search.trim();
  const where: Prisma.QuestionWhereInput = { deletedAt: null };

  if (filters.statuses && filters.statuses.length > 0) {
    where.status = { in: filters.statuses };
  }
  if (filters.courseId) {
    where.courseId = filters.courseId;
  }
  if (filters.uploaderId) {
    where.uploadedBy = filters.uploaderId;
  }
  if (filters.uploadedBy) {
    where.uploadedBy = filters.uploadedBy;
  }
  if (filters.examYear) {
    where.exams = { examYear: filters.examYear, deletedAt: null };
  }

  const offeringWhere: Prisma.CourseOfferingWhereInput = { deletedAt: null };
  if (filters.departmentId) {
    offeringWhere.departmentId = filters.departmentId;
  }
  if (filters.programId) {
    offeringWhere.programId = filters.programId;
  }
  if (filters.departmentIds) {
    offeringWhere.departmentId = filters.departmentId
      ? { in: filters.departmentIds.filter((id) => id === filters.departmentId) }
      : { in: filters.departmentIds };
  }
  const hasOfferingFilter =
    filters.departmentId !== undefined ||
    filters.programId !== undefined ||
    filters.departmentIds !== undefined;

  where.courses = {
    deletedAt: null,
    ...(term
      ? {
          OR: [
            { code: { contains: term, mode: "insensitive" as const } },
            { nameBn: { contains: term, mode: "insensitive" as const } },
            { nameEn: { contains: term, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(hasOfferingFilter ? { courseOfferings: { some: offeringWhere } } : {}),
  };

  return where;
}

export function listAdminQuestions(filters: AdminQuestionListFilters) {
  const where = buildAdminQuestionWhere(filters);
  const skip = (filters.page - 1) * filters.pageSize;
  return Promise.all([
    getPrisma().question.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: filters.pageSize,
      select: adminQuestionListSelect,
    }),
    getPrisma().question.count({ where }),
  ]);
}

export function findQuestionHistory(questionId: bigint) {
  return getPrisma().auditLog.findMany({
    where: { entityType: "question", entityId: questionId.toString() },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      action: true,
      createdAt: true,
      users: { select: { name: true } },
    },
  });
}

export function listCoursesForUpload(input: {
  search: string;
  departmentIds?: bigint[];
  limit: number;
}) {
  const term = input.search.trim();
  return getPrisma().course.findMany({
    where: {
      deletedAt: null,
      ...(term
        ? {
            OR: [
              { code: { contains: term, mode: "insensitive" as const } },
              { nameBn: { contains: term, mode: "insensitive" as const } },
              { nameEn: { contains: term, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(input.departmentIds
        ? {
            courseOfferings: {
              some: { departmentId: { in: input.departmentIds }, deletedAt: null },
            },
          }
        : {}),
    },
    orderBy: [{ code: "asc" }],
    take: input.limit,
    select: {
      id: true,
      code: true,
      nameBn: true,
      nameEn: true,
      courseOfferings: {
        where: { deletedAt: null },
        select: { departments: { select: { id: true, nameBn: true } } },
        take: 10,
      },
    },
  });
}
