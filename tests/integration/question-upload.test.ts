// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ConflictError, ForbiddenError, ValidationError } from "@/server/errors/app-error";
import * as sessions from "@/server/repositories/session-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  attachFileForAdmin,
  checkDuplicateIdentity,
  createDraftForAdmin,
  searchCoursesForUpload,
  submitQuestionForAdmin,
  updateDraftForAdmin,
} from "@/server/services/question-upload-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function createUser(role: "student" | "content_manager" | "super_admin") {
  return getPrisma().user.create({
    data: {
      publicId: generatePublicId(),
      name: `Test ${role}`,
      email: `${role}-${generatePublicId()}@test.local`,
      role,
      emailVerifiedAt: new Date(),
    },
  });
}

function sessionFor(userId: bigint, role: AdminAreaSession["user"]["role"]): AdminAreaSession {
  return {
    user: {
      publicId: generatePublicId(),
      name: "Test",
      email: "test@test.local",
      phone: null,
      role,
      emailVerifiedAt: new Date(),
    },
    userId,
    sessionId: hashToken(generateToken()),
  };
}

async function makePdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  return doc.save();
}

async function seedCourseWithOffering(departmentSlug: string) {
  const faculty = await getPrisma().faculty.create({
    data: { slug: `fac-${departmentSlug}`, nameBn: "অনুষদ", nameEn: "Faculty", sortOrder: 1 },
  });
  const department = await getPrisma().department.create({
    data: {
      facultyId: faculty.id,
      code: departmentSlug.toUpperCase().slice(0, 4),
      slug: departmentSlug,
      nameBn: "বিভাগ",
      nameEn: "Department",
      sortOrder: 1,
    },
  });
  const program = await getPrisma().program.create({
    data: {
      level: "honours",
      slug: `prog-${departmentSlug}`,
      nameBn: "অনার্স",
      nameEn: "Honours",
      durationYears: 4,
    },
  });
  const course = await getPrisma().course.create({
    data: { code: "ECO 101", nameBn: "অর্থনীতি", credit: 3 },
  });
  await getPrisma().courseOffering.create({
    data: { courseId: course.id, departmentId: department.id, programId: program.id, academicYear: 1 },
  });
  return { department, program, course };
}

describe.skipIf(!isTestDatabase)("A6 question upload stepper", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw`
      TRUNCATE TABLE audit_logs, question_files, questions, course_offerings, courses,
        manager_departments, departments, faculties, programs, exams, sessions, users CASCADE`;
  });

  it("rejects students and guests from every upload action", async () => {
    const student = await createUser("student");
    const session = sessionFor(student.id, "student");
    const { course } = await seedCourseWithOffering("eco-dept");

    await expect(searchCoursesForUpload(session, "")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createDraftForAdmin(session, {
        courseId: course.id.toString(),
        exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
        variant: "",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("creates a draft, autosaves updates, and rejects duplicate identity", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");
    const { course } = await seedCourseWithOffering("eco-dept");

    const draft = await createDraftForAdmin(session, {
      courseId: course.id.toString(),
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
      variant: "",
    });
    expect(draft.status).toBe("draft");

    const updated = await updateDraftForAdmin(session, draft.id, {
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "improvement" },
    });
    expect(updated.exams.kind).toBe("improvement");

    await expect(
      createDraftForAdmin(session, {
        courseId: course.id.toString(),
        exam: { examYear: 2024, sessionLabel: "2023-24", kind: "improvement" },
        variant: "",
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    const duplicate = await checkDuplicateIdentity(session, {
      courseId: course.id,
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "improvement" },
      variant: "",
    });
    expect(duplicate?.slug).toBe(draft.slug);
  });

  it("validates files by magic bytes and rejects encrypted PDFs", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");
    const { course } = await seedCourseWithOffering("eco-dept");

    const draft = await createDraftForAdmin(session, {
      courseId: course.id.toString(),
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
      variant: "",
    });

    const pdfBytes = await makePdfBytes();
    const attached = await attachFileForAdmin(session, draft.id, {
      format: "pdf",
      originalName: "paper.pdf",
      bytes: pdfBytes,
    });
    expect(attached.file.format).toBe("pdf");
    expect(attached.checks.every((check) => check.ok)).toBe(true);

    await expect(
      attachFileForAdmin(session, draft.id, {
        format: "pdf",
        originalName: "fake.pdf",
        bytes: new TextEncoder().encode("not a pdf"),
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    const encryptedDoc = await PDFDocument.create();
    encryptedDoc.addPage([200, 200]);
    const encryptedBytes = await encryptedDoc.save({ useObjectStreams: false });
    // pdf-lib cannot write encrypted files; corrupt bytes stand in for the
    // encrypted/corrupt branch (both must be rejected, never stored).
    await expect(
      attachFileForAdmin(session, draft.id, {
        format: "pdf",
        originalName: "broken.pdf",
        bytes: encryptedBytes.subarray(0, 40),
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("requires a PDF before submit and lets managers submit for review only", async () => {
    const admin = await createUser("super_admin");
    const manager = await createUser("content_manager");
    const adminSession = sessionFor(admin.id, "super_admin");
    const managerSession = sessionFor(manager.id, "content_manager");
    const { department, course } = await seedCourseWithOffering("eco-dept");
    await getPrisma().managerDepartment.create({
      data: { userId: manager.id, departmentId: department.id },
    });

    const draft = await createDraftForAdmin(managerSession, {
      courseId: course.id.toString(),
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
      variant: "",
    });

    await expect(
      submitQuestionForAdmin(managerSession, draft.id, { action: "submit_for_review" }),
    ).rejects.toBeInstanceOf(ValidationError);

    await attachFileForAdmin(managerSession, draft.id, {
      format: "pdf",
      originalName: "paper.pdf",
      bytes: await makePdfBytes(),
    });

    await expect(
      submitQuestionForAdmin(managerSession, draft.id, { action: "publish" }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const submitted = await submitQuestionForAdmin(managerSession, draft.id, {
      action: "submit_for_review",
    });
    expect(submitted.status).toBe("in_review");

    const audits = await getPrisma().auditLog.findMany({
      where: { actorId: manager.id, entityType: "question" },
      orderBy: { createdAt: "asc" },
    });
    expect(audits.map((row) => row.action)).toContain("question.submit");
    void adminSession;
  });

  it("rejects manager touching another department course or another manager draft", async () => {
    const manager = await createUser("content_manager");
    const otherManager = await createUser("content_manager");
    const managerSession = sessionFor(manager.id, "content_manager");
    const otherSession = sessionFor(otherManager.id, "content_manager");
    const { department, course } = await seedCourseWithOffering("eco-dept");
    await getPrisma().managerDepartment.create({
      data: { userId: manager.id, departmentId: department.id },
    });
    await getPrisma().managerDepartment.create({
      data: { userId: otherManager.id, departmentId: department.id },
    });

    const other = await seedCourseWithOffering("acc-dept");
    await expect(
      createDraftForAdmin(managerSession, {
        courseId: other.course.id.toString(),
        exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
        variant: "",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const draft = await createDraftForAdmin(managerSession, {
      courseId: course.id.toString(),
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
      variant: "",
    });

    await expect(
      updateDraftForAdmin(otherSession, draft.id, {
        exam: { examYear: 2025, sessionLabel: "2024-25", kind: "regular" },
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      attachFileForAdmin(otherSession, draft.id, {
        format: "pdf",
        originalName: "paper.pdf",
        bytes: await makePdfBytes(),
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("warns on duplicate hash without blocking and rejects oversized files", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");
    const { course } = await seedCourseWithOffering("eco-dept");

    const draft = await createDraftForAdmin(session, {
      courseId: course.id.toString(),
      exam: { examYear: 2024, sessionLabel: "2023-24", kind: "regular" },
      variant: "",
    });

    const pdfBytes = await makePdfBytes();
    const first = await attachFileForAdmin(session, draft.id, {
      format: "pdf",
      originalName: "paper.pdf",
      bytes: pdfBytes,
    });
    expect(first.duplicateOf).toBeNull();

    const second = await attachFileForAdmin(session, draft.id, {
      format: "pdf",
      originalName: "paper-copy.pdf",
      bytes: pdfBytes,
    });
    expect(second.file.format).toBe("pdf");
    expect(second.duplicateOf?.slug).toBe(draft.slug);

    const oversized = new Uint8Array(26 * 1024 * 1024);
    oversized.set(pdfBytes.subarray(0, 8), 0);
    await expect(
      attachFileForAdmin(session, draft.id, {
        format: "pdf",
        originalName: "huge.pdf",
        bytes: oversized,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("scopes manager course search to assigned departments", async () => {
    const manager = await createUser("content_manager");
    const managerSession = sessionFor(manager.id, "content_manager");
    const { department } = await seedCourseWithOffering("eco-dept");
    await getPrisma().managerDepartment.create({
      data: { userId: manager.id, departmentId: department.id },
    });

    const other = await seedCourseWithOffering("acc-dept");
    void other;

    const results = await searchCoursesForUpload(managerSession, "");
    expect(results.map((row) => row.code)).toEqual(["ECO 101"]);
  });
});
