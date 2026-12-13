import { createHash, randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { getStorageAdapter } from "@/server/adapters/storage/local-storage-adapter";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as courses from "@/server/repositories/course-repository";
import * as questions from "@/server/repositories/question-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { canManageQuestion, canPublishQuestion } from "@/server/policies/question-policy";
import { getSettings } from "@/server/services/settings-service";
import { normalizeCourseCode } from "@/server/validators/course-code";
import {
  UploadValidationError,
  validateUploadFile,
  type FileCheckResult,
} from "@/server/validators/file-validation";
import {
  draftCreateSchema,
  draftUpdateSchema,
  submitQuestionSchema,
  type DraftCreateInput,
  type DraftUpdateInput,
  type ExamInput,
} from "@/server/validators/question";
import type { FileFormat } from "@/generated/prisma/client";

function requireAdminArea(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin" && session.user.role !== "content_manager") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

async function managerDepartmentIds(session: AdminAreaSession): Promise<bigint[] | undefined> {
  if (session.user.role !== "content_manager") {
    return undefined;
  }
  const rows = await questions.listManagerDepartmentIds(session.userId);
  return rows.map((row) => row.departmentId);
}

async function assertCourseAllowed(session: AdminAreaSession, courseId: bigint): Promise<void> {
  const course = await courses.findCourseById(courseId);
  if (!course) {
    throw new NotFoundError(messages.adminCourses.notFound);
  }
  if (session.user.role === "content_manager") {
    const departmentIds = await managerDepartmentIds(session);
    const allowed = await getPrisma().courseOffering.findFirst({
      where: {
        courseId,
        deletedAt: null,
        departmentId: { in: departmentIds ?? [] },
      },
      select: { id: true },
    });
    if (!allowed) {
      throw new ForbiddenError(messages.errors.forbidden);
    }
  }
}

async function assertCanEditQuestion(session: AdminAreaSession, questionId: bigint) {
  const question = await questions.findQuestionById(questionId);
  if (!question) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  if (!canManageQuestion(session.user.role, question.uploadedBy, session.userId)) {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  return question;
}

function buildSlug(courseCode: string, examYear: number, variant: string): string {
  const base = `${normalizeCourseCode(courseCode).toLowerCase()}-${examYear}`;
  const suffix = variant
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return suffix ? `${base}-${suffix}` : base;
}

async function resolveExam(tx: Parameters<typeof questions.createExam>[0], exam: ExamInput) {
  const sessionLabel = exam.sessionLabel ?? null;
  const existing = await questions.findExamByIdentity(exam.examYear, sessionLabel, exam.kind);
  if (existing) {
    return existing.id;
  }
  const created = await questions.createExam(tx, {
    examYear: exam.examYear,
    sessionLabel,
    kind: exam.kind,
  });
  return created.id;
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

export async function searchCoursesForUpload(
  session: AdminAreaSession,
  search: string,
  limit = 20,
) {
  requireAdminArea(session);
  const departmentIds = await managerDepartmentIds(session);
  return questions.listCoursesForUpload({ search, departmentIds, limit });
}

export async function listRecentExamsForUpload(session: AdminAreaSession) {
  requireAdminArea(session);
  return questions.listRecentExams(30);
}

/** Live duplicate check for step 2 (course + exam + variant identity). */
export async function checkDuplicateIdentity(
  session: AdminAreaSession,
  input: { courseId: bigint; exam: ExamInput; variant: string },
) {
  requireAdminArea(session);
  await assertCourseAllowed(session, input.courseId);

  const exam = await questions.findExamByIdentity(
    input.exam.examYear,
    input.exam.sessionLabel ?? null,
    input.exam.kind,
  );
  if (!exam) {
    return null;
  }
  const existing = await questions.findQuestionByIdentity(
    input.courseId,
    exam.id,
    input.variant.trim(),
  );
  return existing
    ? { id: existing.id.toString(), slug: existing.slug, status: existing.status }
    : null;
}

export async function createDraftForAdmin(session: AdminAreaSession, input: unknown) {
  requireAdminArea(session);
  const parsed = draftCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: DraftCreateInput = parsed.data;
  const courseId = BigInt(data.courseId);
  await assertCourseAllowed(session, courseId);

  const course = await courses.findCourseById(courseId);
  if (!course) {
    throw new NotFoundError(messages.adminCourses.notFound);
  }

  return getPrisma().$transaction(async (tx) => {
    const examId = await resolveExam(tx, data.exam);
    const variant = data.variant.trim();

    const duplicate = await questions.findQuestionByIdentity(courseId, examId, variant);
    if (duplicate) {
      throw new ConflictError(messages.adminUpload.duplicateIdentity, {
        existingQuestionId: duplicate.id.toString(),
        existingSlug: duplicate.slug,
      });
    }

    const slug = buildSlug(course.code, data.exam.examYear, variant);
    const slugOwner = await questions.findQuestionBySlug(slug);
    if (slugOwner) {
      throw new ConflictError(messages.adminUpload.duplicateIdentity, {
        existingQuestionId: slugOwner.id.toString(),
        existingSlug: slug,
      });
    }

    const question = await questions.createQuestion(tx, {
      courseId,
      examId,
      variant,
      slug,
      uploadedBy: session.userId,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.draft.create",
      entityType: "question",
      entityId: question.id.toString(),
      afterData: toAuditData(question),
    });
    return question;
  });
}

export async function updateDraftForAdmin(
  session: AdminAreaSession,
  questionId: bigint,
  input: unknown,
) {
  requireAdminArea(session);
  const parsed = draftUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: DraftUpdateInput = parsed.data;
  const existing = await assertCanEditQuestion(session, questionId);

  if (existing.status !== "draft") {
    throw new ConflictError(messages.adminUpload.notDraft);
  }

  const nextCourseId = data.courseId ? BigInt(data.courseId) : existing.courseId;
  if (data.courseId) {
    await assertCourseAllowed(session, nextCourseId);
  }

  return getPrisma().$transaction(async (tx) => {
    const nextExamId = data.exam ? await resolveExam(tx, data.exam) : existing.examId;
    const nextVariant = data.variant !== undefined ? data.variant.trim() : existing.variant;

    const duplicate = await questions.findQuestionByIdentity(nextCourseId, nextExamId, nextVariant);
    if (duplicate && duplicate.id !== questionId) {
      throw new ConflictError(messages.adminUpload.duplicateIdentity, {
        existingQuestionId: duplicate.id.toString(),
        existingSlug: duplicate.slug,
      });
    }

    const question = await questions.updateQuestion(tx, questionId, {
      courseId: nextCourseId,
      examId: nextExamId,
      variant: nextVariant,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.draft.update",
      entityType: "question",
      entityId: questionId.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(question),
    });
    return question;
  });
}

export async function getDraftForAdmin(session: AdminAreaSession, questionId: bigint) {
  requireAdminArea(session);
  return assertCanEditQuestion(session, questionId);
}

export interface AttachFileInput {
  format: FileFormat;
  originalName: string;
  bytes: Uint8Array;
}

export async function attachFileForAdmin(
  session: AdminAreaSession,
  questionId: bigint,
  input: AttachFileInput,
) {
  requireAdminArea(session);
  const existing = await assertCanEditQuestion(session, questionId);
  if (existing.status !== "draft") {
    throw new ConflictError(messages.adminUpload.notDraft);
  }

  const settings = await getSettings();
  const maxMb = typeof settings.max_upload_mb === "number" ? settings.max_upload_mb : 25;
  const maxBytes = maxMb * 1024 * 1024;

  const sha256 = createHash("sha256").update(input.bytes).digest("hex");
  const duplicateFile = await questions.findFileByHash(sha256);

  let validated;
  try {
    validated = await validateUploadFile({
      bytes: input.bytes,
      declaredFormat: input.format,
      maxBytes,
      duplicateHash: duplicateFile?.sha256 ?? null,
      sha256,
    });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      throw new ValidationError(messages.adminUpload.fileInvalid, {
        code: error.code,
        checks: error.checks,
      });
    }
    throw error;
  }

  const storage = getStorageAdapter();
  const year = new Date().getFullYear();
  const extension =
    validated.format === "pdf" ? "pdf" : validated.format === "docx" ? "docx" : "md";
  const storageKey = `${year}/${randomUUID()}.${extension}`;
  await storage.put(storageKey, input.bytes);

  const previous = await questions.findFileByQuestionAndFormat(questionId, validated.format);

  const file = await getPrisma().$transaction(async (tx) => {
    const record = previous
      ? await questions.replaceQuestionFile(tx, previous.id, {
          storageKey,
          originalName: input.originalName,
          mimeType: validated.mimeType,
          sizeBytes: BigInt(validated.sizeBytes),
          sha256: validated.sha256,
          uploadedBy: session.userId,
        })
      : await questions.createQuestionFile(tx, {
          questionId,
          format: validated.format,
          storageKey,
          originalName: input.originalName,
          mimeType: validated.mimeType,
          sizeBytes: BigInt(validated.sizeBytes),
          sha256: validated.sha256,
          uploadedBy: session.userId,
        });

    await writeAudit(tx, {
      actorId: session.userId,
      action: previous ? "question.file.replace" : "question.file.attach",
      entityType: "question_file",
      entityId: record.id.toString(),
      afterData: {
        questionId: questionId.toString(),
        format: validated.format,
        sizeBytes: validated.sizeBytes,
        sha256: validated.sha256,
      },
    });
    return record;
  });

  if (previous && previous.storageKey !== storageKey) {
    await storage.delete(previous.storageKey).catch(() => undefined);
  }

  return {
    file: {
      id: file.id.toString(),
      format: file.format,
      originalName: file.originalName,
      sizeBytes: file.sizeBytes.toString(),
      sha256: file.sha256,
    },
    checks: validated.checks as FileCheckResult[],
    duplicateOf: duplicateFile
      ? { questionId: duplicateFile.questionId.toString(), slug: duplicateFile.questions.slug }
      : null,
  };
}

export async function removeFileForAdmin(
  session: AdminAreaSession,
  questionId: bigint,
  format: FileFormat,
) {
  requireAdminArea(session);
  const existing = await assertCanEditQuestion(session, questionId);
  if (existing.status !== "draft") {
    throw new ConflictError(messages.adminUpload.notDraft);
  }

  const file = await questions.findFileByQuestionAndFormat(questionId, format);
  if (!file) {
    throw new NotFoundError(messages.adminUpload.fileNotFound);
  }

  const removed = await getPrisma().$transaction(async (tx) => {
    const record = await questions.softDeleteQuestionFile(tx, file.id, new Date());
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.file.remove",
      entityType: "question_file",
      entityId: file.id.toString(),
      beforeData: { questionId: questionId.toString(), format },
      afterData: { deletedAt: record.deletedAt?.toISOString() ?? null },
    });
    return record;
  });

  await getStorageAdapter()
    .delete(file.storageKey)
    .catch(() => undefined);
  return removed;
}

export interface AdminQuestionListQuery {
  search: string;
  statuses?: ("draft" | "in_review" | "published" | "rejected" | "unpublished")[];
  departmentId?: bigint;
  programId?: bigint;
  examYear?: number;
  uploaderId?: bigint;
  courseId?: bigint;
  page: number;
  pageSize: number;
}

function toAdminQuestionRow(row: {
  id: bigint;
  status: string;
  variant: string;
  slug: string;
  downloadCount: number;
  createdAt: Date;
  courses: { id: bigint; code: string; nameBn: string | null; nameEn: string | null };
  exams: { id: bigint; examYear: number; sessionLabel: string | null; kind: string };
  uploadedByUser: {
    id: bigint;
    name: string;
    departments: { id: bigint; nameBn: string; slug: string } | null;
  };
  questionFiles: { id: bigint; format: string; originalName: string; sizeBytes: bigint }[];
}) {
  return {
    id: row.id.toString(),
    status: row.status,
    variant: row.variant,
    slug: row.slug,
    downloadCount: row.downloadCount,
    createdAt: row.createdAt.toISOString(),
    course: {
      id: row.courses.id.toString(),
      code: row.courses.code,
      nameBn: row.courses.nameBn,
      nameEn: row.courses.nameEn,
    },
    exam: {
      id: row.exams.id.toString(),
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
    files: row.questionFiles.map((file) => ({
      id: file.id.toString(),
      format: file.format,
      originalName: file.originalName,
      sizeBytes: file.sizeBytes.toString(),
    })),
  };
}

/**
 * Questions list (C2). Super admin sees every question; a content manager
 * sees only their own uploads in their assigned departments.
 */
export async function listQuestionsForAdmin(
  session: AdminAreaSession,
  query: AdminQuestionListQuery,
) {
  requireAdminArea(session);

  let uploadedBy: bigint | undefined;
  let departmentIds: bigint[] | undefined;
  if (session.user.role === "content_manager") {
    uploadedBy = session.userId;
    departmentIds = await managerDepartmentIds(session);
    if (query.departmentId && !(departmentIds ?? []).includes(query.departmentId)) {
      return { rows: [], total: 0, page: query.page, pageSize: query.pageSize };
    }
    if (query.uploaderId && query.uploaderId !== session.userId) {
      return { rows: [], total: 0, page: query.page, pageSize: query.pageSize };
    }
  }

  const [rows, total] = await questions.listAdminQuestions({
    ...query,
    uploadedBy,
    departmentIds,
  });
  return {
    rows: rows.map(toAdminQuestionRow),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

/** Question detail (C2): metadata, files and audit history. */
export async function getQuestionForAdmin(session: AdminAreaSession, questionId: bigint) {
  requireAdminArea(session);
  const question = await questions.findQuestionById(questionId);
  if (!question) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  if (session.user.role === "content_manager") {
    if (!canManageQuestion(session.user.role, question.uploadedBy, session.userId)) {
      throw new ForbiddenError(messages.errors.forbidden);
    }
    await assertCourseAllowed(session, question.courseId);
  }

  const history = await questions.findQuestionHistory(questionId);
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
    history: history.map((row) => ({
      id: row.id.toString(),
      action: row.action,
      createdAt: row.createdAt.toISOString(),
      actorName: row.users?.name ?? null,
    })),
  };
}

/**
 * Replace a published question's file in place (same question_files row,
 * one transaction). Never soft-deletes the published PDF row.
 */
export async function replacePublishedFileForAdmin(
  session: AdminAreaSession,
  questionId: bigint,
  input: AttachFileInput,
) {
  requireSuperAdmin(session);
  const existing = await questions.findQuestionById(questionId);
  if (!existing) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  if (existing.status !== "published") {
    throw new ConflictError(messages.adminUpload.notDraft);
  }

  const settings = await getSettings();
  const maxMb = typeof settings.max_upload_mb === "number" ? settings.max_upload_mb : 25;
  const maxBytes = maxMb * 1024 * 1024;

  const sha256 = createHash("sha256").update(input.bytes).digest("hex");
  const duplicateFile = await questions.findFileByHash(sha256);

  let validated;
  try {
    validated = await validateUploadFile({
      bytes: input.bytes,
      declaredFormat: input.format,
      maxBytes,
      duplicateHash: duplicateFile?.sha256 ?? null,
      sha256,
    });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      throw new ValidationError(messages.adminUpload.fileInvalid, {
        code: error.code,
        checks: error.checks,
      });
    }
    throw error;
  }

  const previous = await questions.findFileByQuestionAndFormat(questionId, validated.format);
  if (!previous) {
    throw new NotFoundError(messages.adminUpload.fileNotFound);
  }

  const storage = getStorageAdapter();
  const year = new Date().getFullYear();
  const extension =
    validated.format === "pdf" ? "pdf" : validated.format === "docx" ? "docx" : "md";
  const storageKey = `${year}/${randomUUID()}.${extension}`;
  await storage.put(storageKey, input.bytes);

  const file = await getPrisma().$transaction(async (tx) => {
    const record = await questions.replaceQuestionFile(tx, previous.id, {
      storageKey,
      originalName: input.originalName,
      mimeType: validated.mimeType,
      sizeBytes: BigInt(validated.sizeBytes),
      sha256: validated.sha256,
      uploadedBy: session.userId,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "question.file.replace",
      entityType: "question_file",
      entityId: record.id.toString(),
      afterData: { questionId: questionId.toString(), format: validated.format },
    });
    return record;
  });

  if (previous.storageKey !== storageKey) {
    await storage.delete(previous.storageKey).catch(() => undefined);
  }

  return {
    file: {
      id: file.id.toString(),
      format: file.format,
      originalName: file.originalName,
      sizeBytes: file.sizeBytes.toString(),
      sha256: file.sha256,
    },
    checks: validated.checks as FileCheckResult[],
  };
}

export type BulkQuestionAction = "submit_for_review" | "approve" | "unpublish";

export interface BulkQuestionResult {
  updated: string[];
  skipped: string[];
}

/** Bulk submit-for-review (manager) / approve / unpublish (super admin). */
export async function bulkQuestionActionForAdmin(
  session: AdminAreaSession,
  ids: bigint[],
  action: BulkQuestionAction,
): Promise<BulkQuestionResult> {
  requireAdminArea(session);
  if (action !== "submit_for_review") {
    requireSuperAdmin(session);
  }

  const updated: string[] = [];
  const skipped: string[] = [];

  for (const id of ids) {
    const existing = await questions.findQuestionById(id);
    if (!existing) {
      skipped.push(id.toString());
      continue;
    }

    if (action === "submit_for_review") {
      if (!canManageQuestion(session.user.role, existing.uploadedBy, session.userId)) {
        skipped.push(id.toString());
        continue;
      }
      if (existing.status !== "draft") {
        skipped.push(id.toString());
        continue;
      }
      const hasPdf = existing.questionFiles.some((file) => file.format === "pdf");
      if (!hasPdf) {
        skipped.push(id.toString());
        continue;
      }
      await getPrisma().$transaction(async (tx) => {
        const row = await questions.updateQuestion(tx, id, { status: "in_review" });
        await writeAudit(tx, {
          actorId: session.userId,
          action: "question.submit",
          entityType: "question",
          entityId: id.toString(),
          beforeData: toAuditData(existing),
          afterData: toAuditData(row),
        });
      });
      updated.push(id.toString());
      continue;
    }

    if (action === "approve") {
      if (existing.status !== "in_review") {
        skipped.push(id.toString());
        continue;
      }
      const hasPdf = existing.questionFiles.some((file) => file.format === "pdf");
      if (!hasPdf) {
        skipped.push(id.toString());
        continue;
      }
      const now = new Date();
      await getPrisma().$transaction(async (tx) => {
        const row = await questions.updateQuestionReview(tx, id, {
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
          afterData: toAuditData(row),
        });
      });
      revalidateTag("questions", "max");
      revalidateTag(`course:${existing.courseId.toString()}`, "max");
      updated.push(id.toString());
      continue;
    }

    // unpublish
    if (existing.status !== "published") {
      skipped.push(id.toString());
      continue;
    }
    const now = new Date();
    await getPrisma().$transaction(async (tx) => {
      const row = await questions.updateQuestionReview(tx, id, {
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
        afterData: toAuditData(row),
      });
    });
    revalidateTag("questions", "max");
    revalidateTag(`course:${existing.courseId.toString()}`, "max");
    updated.push(id.toString());
  }

  return { updated, skipped };
}

export async function submitQuestionForAdmin(
  session: AdminAreaSession,
  questionId: bigint,
  input: unknown,
) {
  requireAdminArea(session);
  const parsed = submitQuestionSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const existing = await assertCanEditQuestion(session, questionId);
  if (existing.status !== "draft") {
    throw new ConflictError(messages.adminUpload.notDraft);
  }

  const hasPdf = existing.questionFiles.some((file) => file.format === "pdf");
  if (!hasPdf) {
    throw new ValidationError(messages.adminUpload.pdfRequired);
  }

  const action = parsed.data.action;
  if (action === "publish" && !canPublishQuestion(session.user.role)) {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  const nextStatus =
    action === "publish" ? "published" : action === "submit_for_review" ? "in_review" : "draft";

  const question = await getPrisma().$transaction(async (tx) => {
    const updated = await questions.updateQuestion(tx, questionId, {
      status: nextStatus,
      publishedAt: nextStatus === "published" ? new Date() : undefined,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action:
        nextStatus === "published"
          ? "question.publish"
          : nextStatus === "in_review"
            ? "question.submit"
            : "question.draft.keep",
      entityType: "question",
      entityId: questionId.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(updated),
    });
    return updated;
  });

  if (nextStatus === "published") {
    revalidateTag("questions", "max");
  }

  return question;
}
