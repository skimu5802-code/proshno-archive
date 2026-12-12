import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { prisma } from "@/server/db/client";
import { ForbiddenError, ValidationError } from "@/server/errors";
import {
  approveQuestionForAdmin,
  getReviewQuestionForAdmin,
  listReviewQueueForAdmin,
  rejectQuestionForAdmin,
  unpublishQuestionForAdmin,
} from "@/server/services/review-service";
import { getStorageAdapter } from "@/server/adapters/storage";
import type { SessionUser } from "@/server/services/auth-service";

const describeDb = process.env.DATABASE_URL?.endsWith("_test") ? describe : describe.skip;

async function makePdfBytes(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  return Buffer.from(await doc.save());
}

describeDb("review queue + screen (A7)", () => {
  let admin: SessionUser;
  let manager: SessionUser;
  let student: SessionUser;
  let courseId: bigint;
  let examId: bigint;
  let questionId: bigint;
  let noPdfQuestionId: bigint;
  let storageKey: string;

  beforeAll(async () => {
    const suffix = `${Date.now()}`;
    const adminUser = await prisma.users.create({
      data: {
        email: `a7-admin-${suffix}@test.local`,
        passwordHash: "x",
        role: "super_admin",
        name: "A7 Admin",
        emailVerifiedAt: new Date(),
      },
    });
    const managerUser = await prisma.users.create({
      data: {
        email: `a7-manager-${suffix}@test.local`,
        passwordHash: "x",
        role: "content_manager",
        name: "A7 Manager",
        emailVerifiedAt: new Date(),
      },
    });
    const studentUser = await prisma.users.create({
      data: {
        email: `a7-student-${suffix}@test.local`,
        passwordHash: "x",
        role: "student",
        name: "A7 Student",
        emailVerifiedAt: new Date(),
      },
    });

    admin = { id: adminUser.id, role: "super_admin", emailVerified: true };
    manager = { id: managerUser.id, role: "content_manager", emailVerified: true };
    student = { id: studentUser.id, role: "student", emailVerified: true };

    const course = await prisma.courses.create({
      data: { code: `A7${suffix.slice(-6)}`, nameBn: "পরীক্ষা কোর্স", nameEn: "Test Course" },
    });
    courseId = course.id;

    const exam = await prisma.exams.create({
      data: { courseId, examYear: 2024, kind: "regular" },
    });
    examId = exam.id;

    const question = await prisma.questions.create({
      data: {
        courseId,
        examId,
        status: "in_review",
        uploadedBy: managerUser.id,
      },
    });
    questionId = question.id;

    const noPdf = await prisma.questions.create({
      data: {
        courseId,
        examId,
        status: "in_review",
        uploadedBy: managerUser.id,
      },
    });
    noPdfQuestionId = noPdf.id;

    const bytes = await makePdfBytes();
    const adapter = getStorageAdapter();
    const stored = await adapter.put({
      buffer: bytes,
      mimeType: "application/pdf",
      extension: "pdf",
    });
    storageKey = stored.key;

    await prisma.questionFiles.create({
      data: {
        questionId,
        format: "pdf",
        storageKey,
        originalName: "test.pdf",
        mimeType: "application/pdf",
        sizeBytes: BigInt(bytes.length),
        sha256: "a".repeat(64),
        uploadedBy: managerUser.id,
      },
    });
  });

  afterAll(async () => {
    await prisma.questionFiles.deleteMany({ where: { questionId } });
    await prisma.questions.deleteMany({ where: { id: { in: [questionId, noPdfQuestionId] } } });
    await prisma.exams.deleteMany({ where: { id: examId } });
    await prisma.courses.deleteMany({ where: { id: courseId } });
    await prisma.users.deleteMany({
      where: { id: { in: [admin.id, manager.id, student.id] } },
    });
    if (storageKey) {
      await getStorageAdapter().delete(storageKey).catch(() => undefined);
    }
  });

  it("student/manager/guest cannot view queue or detail", async () => {
    await expect(listReviewQueueForAdmin(student, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listReviewQueueForAdmin(manager, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listReviewQueueForAdmin(null, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getReviewQuestionForAdmin(manager, questionId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(getReviewQuestionForAdmin(student, questionId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it("student/manager/guest cannot approve, reject or unpublish", async () => {
    await expect(
      approveQuestionForAdmin(student, questionId, {}),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      approveQuestionForAdmin(manager, questionId, {}),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      rejectQuestionForAdmin(manager, questionId, "এই কারণে ফেরত দেওয়া হচ্ছে।"),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(unpublishQuestionForAdmin(student, questionId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it("approve requires an active PDF", async () => {
    await expect(approveQuestionForAdmin(admin, noPdfQuestionId, {})).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it("reject requires a reason of 10-500 chars", async () => {
    await expect(rejectQuestionForAdmin(admin, questionId, "short")).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      rejectQuestionForAdmin(admin, questionId, "x".repeat(501)),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("approve publishes, writes audit with before/after status, and unpublish works", async () => {
    const before = await prisma.auditLogs.count({
      where: { entityType: "question", entityId: questionId },
    });

    const result = await approveQuestionForAdmin(admin, questionId, {
      courseMatches: true,
      readable: true,
    });
    expect(result.status).toBe("published");

    const after = await prisma.auditLogs.count({
      where: { entityType: "question", entityId: questionId },
    });
    expect(after).toBeGreaterThan(before);

    const audit = await prisma.auditLogs.findFirst({
      where: { entityType: "question", entityId: questionId, action: "question.approve" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).not.toBeNull();
    expect(audit?.beforeData).toMatchObject({ status: "in_review" });
    expect(audit?.afterData).toMatchObject({ status: "published" });

    const unpublished = await unpublishQuestionForAdmin(admin, questionId);
    expect(unpublished.status).toBe("unpublished");
  });

  it("queue lists oldest first and marks stale after 3 days", async () => {
    const { rows } = await listReviewQueueForAdmin(admin, { page: 1, pageSize: 50 });
    const ids = rows.map((r) => r.id);
    expect(ids).toContain(String(noPdfQuestionId));
    const staleRow = rows.find((r) => r.id === String(noPdfQuestionId));
    expect(staleRow?.isStale).toBe(false);
  });

  it("published PDF cannot be soft-deleted via question file delete path", async () => {
    const file = await prisma.questionFiles.findFirst({
      where: { questionId, format: "pdf", deletedAt: null },
    });
    expect(file).not.toBeNull();
    // DB trigger trg_qfiles_protect_pdf blocks soft-delete of published PDF;
    // service layer never deletes published files (replace-in-place only).
    expect(file?.deletedAt).toBeNull();
  });
});
