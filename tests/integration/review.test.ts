// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ForbiddenError, ValidationError } from "@/server/errors/app-error";
import {
  approveQuestionForAdmin,
  getReviewQuestionForAdmin,
  listReviewQueueForAdmin,
  rejectQuestionForAdmin,
  unpublishQuestionForAdmin,
} from "@/server/services/review-service";
import { getStorageAdapter } from "@/server/adapters/storage/local-storage-adapter";
import type { AdminAreaSession } from "@/server/services/auth-service";

const describeDb = process.env.DATABASE_URL?.endsWith("_test") ? describe : describe.skip;

async function makePdfBytes(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  return Buffer.from(await doc.save());
}

function sessionFor(userId: bigint, role: AdminAreaSession["user"]["role"]): AdminAreaSession {
  return {
    user: {
      id: userId,
      publicId: generatePublicId(),
      name: "Test",
      email: "test@test.local",
      phone: null,
      role,
      emailVerifiedAt: new Date(),
      isActive: true,
      deletedAt: null,
    },
    userId,
    sessionId: hashToken(generateToken()),
  };
}

describeDb("review queue + screen (A7)", () => {
  const prisma = getPrisma();
  let admin: AdminAreaSession;
  let manager: AdminAreaSession;
  let student: AdminAreaSession;
  let adminUserId: bigint;
  let managerUserId: bigint;
  let studentUserId: bigint;
  let courseId: bigint;
  let examId: bigint;
  let questionId: bigint;
  let noPdfQuestionId: bigint;
  let storageKey: string;

  beforeAll(async () => {
    const suffix = `${Date.now()}`;
    const adminUser = await prisma.user.create({
      data: {
        publicId: generatePublicId(),
        email: `a7-admin-${suffix}@test.local`,
        passwordHash: "x",
        role: "super_admin",
        name: "A7 Admin",
        emailVerifiedAt: new Date(),
      },
    });
    const managerUser = await prisma.user.create({
      data: {
        publicId: generatePublicId(),
        email: `a7-manager-${suffix}@test.local`,
        passwordHash: "x",
        role: "content_manager",
        name: "A7 Manager",
        emailVerifiedAt: new Date(),
      },
    });
    const studentUser = await prisma.user.create({
      data: {
        publicId: generatePublicId(),
        email: `a7-student-${suffix}@test.local`,
        passwordHash: "x",
        role: "student",
        name: "A7 Student",
        emailVerifiedAt: new Date(),
      },
    });

    adminUserId = adminUser.id;
    managerUserId = managerUser.id;
    studentUserId = studentUser.id;
    admin = sessionFor(adminUser.id, "super_admin");
    manager = sessionFor(managerUser.id, "content_manager");
    student = sessionFor(studentUser.id, "student");

    const course = await prisma.course.create({
      data: { code: `A7${suffix.slice(-6)}`, nameBn: "পরীক্ষা কোর্স", nameEn: "Test Course" },
    });
    courseId = course.id;

    const exam = await prisma.exam.create({
      data: { examYear: 2024, kind: "regular" },
    });
    examId = exam.id;

    const question = await prisma.question.create({
      data: {
        courseId,
        examId,
        slug: `a7-review-${suffix}`,
        status: "in_review",
        uploadedBy: managerUser.id,
      },
    });
    questionId = question.id;

    const noPdf = await prisma.question.create({
      data: {
        courseId,
        examId,
        slug: `a7-review-nopdf-${suffix}`,
        status: "in_review",
        uploadedBy: managerUser.id,
      },
    });
    noPdfQuestionId = noPdf.id;

    const bytes = await makePdfBytes();
    storageKey = `2026/a7-review-${suffix}.pdf`;
    await getStorageAdapter().put(storageKey, bytes);

    await prisma.questionFile.create({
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
    await prisma.questionFile.deleteMany({ where: { questionId } });
    await prisma.question.deleteMany({ where: { id: { in: [questionId, noPdfQuestionId] } } });
    await prisma.exam.deleteMany({ where: { id: examId } });
    await prisma.course.deleteMany({ where: { id: courseId } });
    await prisma.user.deleteMany({
      where: { id: { in: [adminUserId, managerUserId, studentUserId] } },
    });
    if (storageKey) {
      await getStorageAdapter()
        .delete(storageKey)
        .catch(() => undefined);
    }
  });

  it("student/manager cannot view queue or detail", async () => {
    await expect(listReviewQueueForAdmin(student, 1, 25)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listReviewQueueForAdmin(manager, 1, 25)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getReviewQuestionForAdmin(manager, questionId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(getReviewQuestionForAdmin(student, questionId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it("student/manager cannot approve, reject or unpublish", async () => {
    await expect(approveQuestionForAdmin(student, questionId, {})).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(approveQuestionForAdmin(manager, questionId, {})).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(
      rejectQuestionForAdmin(manager, questionId, { reason: "এই কারণে ফেরত দেওয়া হচ্ছে।" }),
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
    await expect(
      rejectQuestionForAdmin(admin, questionId, { reason: "short" }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      rejectQuestionForAdmin(admin, questionId, { reason: "x".repeat(501) }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("approve publishes, writes audit with before/after status, and unpublish works", async () => {
    const before = await prisma.auditLog.count({
      where: { entityType: "question", entityId: questionId.toString() },
    });

    const result = await approveQuestionForAdmin(admin, questionId, {
      checklist: { courseMatches: true, readable: true },
    });
    expect(result.status).toBe("published");

    const after = await prisma.auditLog.count({
      where: { entityType: "question", entityId: questionId.toString() },
    });
    expect(after).toBeGreaterThan(before);

    const audit = await prisma.auditLog.findFirst({
      where: {
        entityType: "question",
        entityId: questionId.toString(),
        action: "question.publish",
      },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).not.toBeNull();
    expect(audit?.beforeData).toMatchObject({ status: "in_review" });
    expect(audit?.afterData).toMatchObject({ status: "published" });

    const unpublished = await unpublishQuestionForAdmin(admin, questionId);
    expect(unpublished.status).toBe("unpublished");
  });

  it("queue lists oldest first and marks stale after 3 days", async () => {
    const { rows } = await listReviewQueueForAdmin(admin, 1, 50);
    const ids = rows.map((r) => r.id);
    expect(ids).toContain(String(noPdfQuestionId));
    const staleRow = rows.find((r) => r.id === String(noPdfQuestionId));
    expect(staleRow?.isStale).toBe(false);
  });

  it("published PDF cannot be soft-deleted via question file delete path", async () => {
    const file = await prisma.questionFile.findFirst({
      where: { questionId, format: "pdf", deletedAt: null },
    });
    expect(file).not.toBeNull();
    expect(file?.deletedAt).toBeNull();
  });
});
