// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { getPrisma } from "@/server/db/client";
import { ForbiddenError, NotFoundError } from "@/server/errors/app-error";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  bulkQuestionActionForAdmin,
  getQuestionForAdmin,
  listQuestionsForAdmin,
  replacePublishedFileForAdmin,
} from "@/server/services/question-upload-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function makePdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  return doc.save();
}

function sessionFor(user: {
  id: bigint;
  role: "super_admin" | "content_manager" | "student";
}): AdminAreaSession {
  return {
    user: {
      publicId: `test-${user.id.toString()}`,
      name: "Test User",
      email: "test@test.local",
      phone: null,
      role: user.role,
      emailVerifiedAt: new Date(),
      id: BigInt(1),
      isActive: true,
      deletedAt: null,
    },
    userId: user.id,
    sessionId: "test-session",
  };
}

describe.skipIf(!isTestDatabase)("admin questions list + detail (C2)", () => {
  let adminSession: AdminAreaSession;
  let managerSession: AdminAreaSession;
  let adminId: bigint;
  let managerId: bigint;
  let otherManagerId: bigint;
  let departmentId: bigint;
  let otherDepartmentId: bigint;
  let courseId: bigint;
  let otherCourseId: bigint;
  let examId: bigint;
  let draftId: bigint;
  let publishedId: bigint;
  let inReviewId: bigint;
  let otherManagerDraftId: bigint;
  let publishedFileId: bigint;
  let publishedStorageKey: string;

  beforeAll(async () => {
    const prisma = getPrisma();
    const suffix = `${Date.now()}`;

    const admin = await prisma.user.create({
      data: {
        publicId: `c2-admin-${suffix}`,
        name: "C2 Admin",
        email: `c2-admin-${suffix}@test.local`,
        role: "super_admin",
        emailVerifiedAt: new Date(),
      },
    });
    const manager = await prisma.user.create({
      data: {
        publicId: `c2-manager-${suffix}`,
        name: "C2 Manager",
        email: `c2-manager-${suffix}@test.local`,
        role: "content_manager",
        emailVerifiedAt: new Date(),
      },
    });
    const otherManager = await prisma.user.create({
      data: {
        publicId: `c2-other-${suffix}`,
        name: "C2 Other Manager",
        email: `c2-other-${suffix}@test.local`,
        role: "content_manager",
        emailVerifiedAt: new Date(),
      },
    });
    adminId = admin.id;
    managerId = manager.id;
    otherManagerId = otherManager.id;
    adminSession = sessionFor(admin);
    managerSession = sessionFor(manager);

    const faculty = await prisma.faculty.create({
      data: { slug: `c2-faculty-${suffix}`, nameBn: "পরীক্ষা অনুষদ", nameEn: "Test Faculty" },
    });
    const department = await prisma.department.create({
      data: {
        facultyId: faculty.id,
        code: `C2D${suffix.slice(-4)}`,
        slug: `c2-dept-${suffix}`,
        nameBn: "পরীক্ষা বিভাগ",
        nameEn: "Test Department",
      },
    });
    const otherDepartment = await prisma.department.create({
      data: {
        facultyId: faculty.id,
        code: `C2E${suffix.slice(-4)}`,
        slug: `c2-other-dept-${suffix}`,
        nameBn: "অন্য বিভাগ",
        nameEn: "Other Department",
      },
    });
    departmentId = department.id;
    otherDepartmentId = otherDepartment.id;

    await prisma.managerDepartment.create({
      data: { userId: manager.id, departmentId: department.id },
    });
    await prisma.managerDepartment.create({
      data: { userId: otherManager.id, departmentId: otherDepartment.id },
    });

    const program = await prisma.program.create({
      data: {
        level: "honours",
        slug: `c2-program-${suffix}`,
        nameBn: "পরীক্ষা প্রোগ্রাম",
        nameEn: "Test Program",
        durationYears: 4,
      },
    });

    const course = await prisma.course.create({
      data: { code: `C2${suffix.slice(-6)}`, nameBn: "পরীক্ষা কোর্স", nameEn: "Test Course" },
    });
    const otherCourse = await prisma.course.create({
      data: { code: `C2X${suffix.slice(-6)}`, nameBn: "অন্য কোর্স", nameEn: "Other Course" },
    });
    courseId = course.id;
    otherCourseId = otherCourse.id;

    await prisma.courseOffering.create({
      data: {
        courseId: course.id,
        departmentId: department.id,
        programId: program.id,
        academicYear: 1,
      },
    });
    await prisma.courseOffering.create({
      data: {
        courseId: otherCourse.id,
        departmentId: otherDepartment.id,
        programId: program.id,
        academicYear: 1,
      },
    });

    const exam = await prisma.exam.create({
      data: { examYear: 2024, kind: "regular" },
    });
    examId = exam.id;

    const draft = await prisma.question.create({
      data: {
        courseId: course.id,
        examId: exam.id,
        variant: "",
        slug: `c2-draft-${suffix}`,
        status: "draft",
        uploadedBy: manager.id,
      },
    });
    draftId = draft.id;

    const published = await prisma.question.create({
      data: {
        courseId: course.id,
        examId: exam.id,
        variant: "ক",
        slug: `c2-published-${suffix}`,
        status: "published",
        uploadedBy: manager.id,
        publishedAt: new Date(),
      },
    });
    publishedId = published.id;

    const inReview = await prisma.question.create({
      data: {
        courseId: course.id,
        examId: exam.id,
        variant: "খ",
        slug: `c2-review-${suffix}`,
        status: "in_review",
        uploadedBy: manager.id,
      },
    });
    inReviewId = inReview.id;

    const otherDraft = await prisma.question.create({
      data: {
        courseId: otherCourse.id,
        examId: exam.id,
        variant: "",
        slug: `c2-other-draft-${suffix}`,
        status: "draft",
        uploadedBy: otherManager.id,
      },
    });
    otherManagerDraftId = otherDraft.id;

    const pdfBytes = await makePdfBytes();
    publishedStorageKey = `test/c2-${suffix}.pdf`;
    const file = await prisma.questionFile.create({
      data: {
        questionId: published.id,
        format: "pdf",
        storageKey: publishedStorageKey,
        originalName: "published.pdf",
        mimeType: "application/pdf",
        sizeBytes: BigInt(pdfBytes.length),
        sha256: "b".repeat(64),
        uploadedBy: manager.id,
      },
    });
    publishedFileId = file.id;

    await prisma.questionFile.create({
      data: {
        questionId: inReview.id,
        format: "pdf",
        storageKey: `test/c2-review-${suffix}.pdf`,
        originalName: "review.pdf",
        mimeType: "application/pdf",
        sizeBytes: BigInt(pdfBytes.length),
        sha256: "c".repeat(64),
        uploadedBy: manager.id,
      },
    });

    await prisma.questionFile.create({
      data: {
        questionId: draft.id,
        format: "pdf",
        storageKey: `test/c2-draft-${suffix}.pdf`,
        originalName: "draft.pdf",
        mimeType: "application/pdf",
        sizeBytes: BigInt(pdfBytes.length),
        sha256: "d".repeat(64),
        uploadedBy: manager.id,
      },
    });
  });

  afterAll(async () => {
    const prisma = getPrisma();
    await prisma.questionFile.deleteMany({
      where: { questionId: { in: [draftId, publishedId, inReviewId, otherManagerDraftId] } },
    });
    await prisma.question.deleteMany({
      where: { id: { in: [draftId, publishedId, inReviewId, otherManagerDraftId] } },
    });
    await prisma.auditLog.deleteMany({
      where: {
        entityType: "question",
        entityId: {
          in: [
            draftId.toString(),
            publishedId.toString(),
            inReviewId.toString(),
            otherManagerDraftId.toString(),
          ],
        },
      },
    });
    await prisma.courseOffering.deleteMany({
      where: { courseId: { in: [courseId, otherCourseId] } },
    });
    await prisma.exam.delete({ where: { id: examId } }).catch(() => undefined);
    await prisma.course.deleteMany({ where: { id: { in: [courseId, otherCourseId] } } });
    await prisma.managerDepartment.deleteMany({
      where: { userId: { in: [managerId, otherManagerId] } },
    });
    await prisma.department.deleteMany({
      where: { id: { in: [departmentId, otherDepartmentId] } },
    });
    await prisma.program.deleteMany({ where: { slug: { startsWith: "c2-program-" } } });
    await prisma.faculty.deleteMany({ where: { slug: { startsWith: "c2-faculty-" } } });
    await prisma.user.deleteMany({ where: { id: { in: [adminId, managerId, otherManagerId] } } });
  });

  it("super admin lists every question; manager lists only own scoped questions", async () => {
    const adminList = await listQuestionsForAdmin(adminSession, {
      search: "",
      page: 1,
      pageSize: 50,
    });
    const adminIds = adminList.rows.map((row) => row.id);
    expect(adminIds).toContain(draftId.toString());
    expect(adminIds).toContain(publishedId.toString());
    expect(adminIds).toContain(otherManagerDraftId.toString());

    const managerList = await listQuestionsForAdmin(managerSession, {
      search: "",
      page: 1,
      pageSize: 50,
    });
    const managerIds = managerList.rows.map((row) => row.id);
    expect(managerIds).toContain(draftId.toString());
    expect(managerIds).not.toContain(otherManagerDraftId.toString());
  });

  it("status filter narrows the list", async () => {
    const result = await listQuestionsForAdmin(adminSession, {
      search: "",
      statuses: ["published"],
      page: 1,
      pageSize: 50,
    });
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rows.every((row) => row.status === "published")).toBe(true);
    expect(result.rows.map((row) => row.id)).toContain(publishedId.toString());
  });

  it("manager cannot view another manager's question detail", async () => {
    await expect(getQuestionForAdmin(managerSession, otherManagerDraftId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(getQuestionForAdmin(adminSession, otherManagerDraftId)).resolves.toMatchObject({
      question: { id: otherManagerDraftId.toString() },
    });
    await expect(getQuestionForAdmin(adminSession, 999999999n)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("detail returns files and history", async () => {
    const detail = await getQuestionForAdmin(adminSession, publishedId);
    expect(detail.question.id).toBe(publishedId.toString());
    expect(detail.question.questionFiles.length).toBeGreaterThan(0);
    expect(Array.isArray(detail.history)).toBe(true);
  });

  it("manager cannot replace a published file; super admin replaces in place", async () => {
    const bytes = await makePdfBytes();
    await expect(
      replacePublishedFileForAdmin(managerSession, publishedId, {
        format: "pdf",
        originalName: "new.pdf",
        bytes,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const before = await getPrisma().questionFile.findUnique({
      where: { id: publishedFileId },
    });
    expect(before).not.toBeNull();

    const result = await replacePublishedFileForAdmin(adminSession, publishedId, {
      format: "pdf",
      originalName: "replaced.pdf",
      bytes,
    });
    expect(result.file.id).toBe(publishedFileId.toString());
    expect(result.file.originalName).toBe("replaced.pdf");

    const after = await getPrisma().questionFile.findUnique({
      where: { id: publishedFileId },
    });
    expect(after?.id).toBe(publishedFileId);
    expect(after?.deletedAt).toBeNull();
    expect(after?.storageKey).not.toBe(before?.storageKey);
  });

  it("bulk submit moves own draft to review; bulk approve publishes", async () => {
    const submitted = await bulkQuestionActionForAdmin(
      managerSession,
      [draftId],
      "submit_for_review",
    );
    expect(submitted.updated).toContain(draftId.toString());
    const afterSubmit = await getPrisma().question.findUnique({ where: { id: draftId } });
    expect(afterSubmit?.status).toBe("in_review");

    const approved = await bulkQuestionActionForAdmin(adminSession, [inReviewId], "approve");
    expect(approved.updated).toContain(inReviewId.toString());
    const afterApprove = await getPrisma().question.findUnique({ where: { id: inReviewId } });
    expect(afterApprove?.status).toBe("published");
  });

  it("bulk unpublish only affects published questions", async () => {
    const result = await bulkQuestionActionForAdmin(
      adminSession,
      [publishedId, draftId],
      "unpublish",
    );
    expect(result.updated).toContain(publishedId.toString());
    expect(result.skipped).toContain(draftId.toString());
    const after = await getPrisma().question.findUnique({ where: { id: publishedId } });
    expect(after?.status).toBe("unpublished");
  });
});
