import { revalidateTag } from "next/cache";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as questions from "@/server/repositories/question-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { formatRelativeBn } from "@/server/services/dashboard-service";
import { reviewApproveSchema, reviewRejectSchema } from "@/server/validators/question";

const DAY_MS = 24 * 60 * 60 * 1000;

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function toAuditData(row: {
  courseId: bigint;
  examId: bigint;
  variant: string;
  slug: string;
  status: string;
}) {
  return {
    courseId: row.courseId.toString(),
    examId: row.examId.toString(),
    variant: row.variant,
    slug: row.slug,
    status: row.status,
  };
}

export async function listReviewQueueForAdmin(
  session: AdminAreaSession,
  page: number,
  pageSize: number,
  now: Date = new Date(),
) {
  requireSuperAdmin(session);
  const [rows, total] = await questions.listReviewQueue(page, pageSize);
  return {
    rows: rows.map((row) => ({
      id: row.id.toString(),
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      waitingMs: now.getTime() - row.createdAt.getTime(),
      isStale: now.getTime() - row.createdAt.getTime() > 3 * DAY_MS,
      waitingLabel: formatRelativeBn(row.createdAt, now),
      course: {
        id: row.courses.id.toString(),
        code: row.courses.code,
        nameBn: row.courses.nameBn,
        nameEn: row.courses.nameEn,
      },
      exam: {
        examYear: row.exams.examYear,
        sessionLabel: row.exams.sessionLabel,
        kind: row.exams.kind,
      },
      uploader: {
        id: row.uploadedByUser.id.toString(),
        name: row.uploadedByUser.name,
        department: row.uploadedByUser.departments
          ? {
              id: row.uploadedByUser.departments.id.toString(),
              nameBn: row.uploadedByUser.departments.nameBn,
              slug: row.uploadedByUser.departments.slug,
            }
          : null,
      },
    })),
    total,
    page,
    pageSize,
  };
}

export async function getReviewQuestionForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);
  const question = await questions.findQuestionById(id);
  if (!question) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  const [prev, next] = await questions.findReviewNeighbors(id);
  return {
    question: {
      ...question,
      id: question.id.toString(),
      courseId: question.courseId.toString(),
      examId: question.examId.toString(),
      uploadedBy: question.uploadedBy.toString(),
      reviewedBy: question.reviewedBy?.toString() ?? null,
      courses: { ...question.courses, id: question.courses.id.toString() },
      exams: { ...question.exams, id: question.exams.id.toString() },
      questionFiles: question.questionFiles.map((file) => ({
        ...file,
        id: file.id.toString(),
        sizeBytes: file.sizeBytes.toString(),
        uploadedBy: file.uploadedBy.toString(),
        createdAt: file.createdAt.toISOString(),
      })),
      createdAt: question.createdAt.toISOString(),
      updatedAt: question.updatedAt.toISOString(),
      reviewedAt: question.reviewedAt?.toISOString() ?? null,
      publishedAt: question.publishedAt?.toISOString() ?? null,
    },
    prevId: prev?.id.toString() ?? null,
    nextId: next?.id.toString() ?? null,
  };
}

export async function approveQuestionForAdmin(
  session: AdminAreaSession,
  id: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const parsed = reviewApproveSchema.safeParse(input ?? {});
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const existing = await questions.findQuestionById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  if (existing.status !== "in_review") {
    throw new ConflictError(messages.adminReview.notInReview);
  }
  const hasPdf = existing.questionFiles.some((file) => file.format === "pdf");
  if (!hasPdf) {
    throw new ValidationError(messages.adminUpload.pdfRequired);
  }

  const now = new Date();
  const question = await getPrisma().$transaction(async (tx) => {
    const updated = await questions.updateQuestionReview(tx, id, {
      status: "published",
      reviewedBy: session.userId,
      reviewedAt: now,
      publishedAt: now,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.publish",
      entityType: "question",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: {
        ...toAuditData(updated),
        checklist: parsed.data.checklist,
      },
    });
    return updated;
  });

  revalidateTag("questions", "max");
  revalidateTag(`course:${existing.courseId.toString()}`, "max");
  return question;
}

export async function rejectQuestionForAdmin(
  session: AdminAreaSession,
  id: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const parsed = reviewRejectSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.adminReview.reasonRequired, parsed.error.issues);
  }

  const existing = await questions.findQuestionById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  if (existing.status !== "in_review") {
    throw new ConflictError(messages.adminReview.notInReview);
  }

  const now = new Date();
  const question = await getPrisma().$transaction(async (tx) => {
    const updated = await questions.updateQuestionReview(tx, id, {
      status: "rejected",
      reviewedBy: session.userId,
      reviewedAt: now,
      reviewNote: parsed.data.reason,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.reject",
      entityType: "question",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: { ...toAuditData(updated), reviewNote: parsed.data.reason },
    });
    return updated;
  });

  return question;
}

export async function unpublishQuestionForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);

  const existing = await questions.findQuestionById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  if (existing.status !== "published") {
    throw new ConflictError(messages.adminReview.notPublished);
  }

  const now = new Date();
  const question = await getPrisma().$transaction(async (tx) => {
    const updated = await questions.updateQuestionReview(tx, id, {
      status: "unpublished",
      reviewedBy: session.userId,
      reviewedAt: now,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.unpublish",
      entityType: "question",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(updated),
    });
    return updated;
  });

  revalidateTag("questions", "max");
  revalidateTag(`course:${existing.courseId.toString()}`, "max");
  return question;
}
