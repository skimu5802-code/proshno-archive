// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getPrisma } from "@/server/db/client";
import { Prisma } from "@/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

describe.skipIf(!isTestDatabase)("database schema", () => {
  it("inserts and reads every table", async () => {
    const prisma = getPrisma();
    await prisma.$executeRaw(Prisma.sql`TRUNCATE TABLE
      faculties, departments, programs, courses, course_offerings, exams,
      users, oauth_accounts, sessions, auth_tokens, two_factor, manager_departments,
      questions, question_files, downloads, site_settings, audit_logs, import_jobs,
      orders, payments, takedown_requests RESTART IDENTITY CASCADE`);

    const faculty = await prisma.faculty.create({
      data: { slug: "test-faculty", nameBn: "টেস্ট অনুষদ", nameEn: "Test Faculty" },
    });
    const department = await prisma.department.create({
      data: {
        facultyId: faculty.id,
        code: "TST",
        slug: "test-department",
        nameBn: "টেস্ট বিভাগ",
        nameEn: "Test Department",
      },
    });
    const program = await prisma.program.create({
      data: {
        level: "honours",
        slug: "test-program",
        nameBn: "টেস্ট প্রোগ্রাম",
        nameEn: "Test Program",
        durationYears: 4,
      },
    });
    const course = await prisma.course.create({
      data: { code: "TST 101", nameBn: "টেস্ট কোর্স", nameEn: "Test Course" },
    });
    const offering = await prisma.courseOffering.create({
      data: {
        courseId: course.id,
        departmentId: department.id,
        programId: program.id,
        academicYear: 1,
      },
    });
    const exam = await prisma.exam.create({ data: { examYear: 2022, kind: "regular" } });
    const user = await prisma.user.create({
      data: {
        publicId: "TESTA1",
        name: "Test Student",
        email: "student@test.local",
        role: "student",
      },
    });
    const manager = await prisma.user.create({
      data: {
        publicId: "TESTB1",
        name: "Test Manager",
        email: "manager@test.local",
        role: "content_manager",
      },
    });
    const question = await prisma.question.create({
      data: { courseId: course.id, examId: exam.id, uploadedBy: user.id, slug: "tst-101-2022" },
    });
    const file = await prisma.questionFile.create({
      data: {
        questionId: question.id,
        format: "pdf",
        storageKey: "2026/test-file.pdf",
        originalName: "test.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1,
        sha256: "a".repeat(64),
        uploadedBy: user.id,
      },
    });
    const download = await prisma.download.create({
      data: { userId: user.id, questionFileId: file.id },
    });
    const setting = await prisma.siteSetting.create({
      data: { key: "test_setting", value: { enabled: true } },
    });
    const audit = await prisma.auditLog.create({
      data: {
        actorId: manager.id,
        action: "test.action",
        entityType: "question",
        entityId: String(question.id),
      },
    });
    const importJob = await prisma.importJob.create({
      data: { type: "departments", fileName: "test.csv", createdBy: manager.id },
    });
    await prisma.managerDepartment.create({
      data: { userId: manager.id, departmentId: department.id, assignedBy: user.id },
    });
    const twoFactor = await prisma.twoFactor.create({
      data: { userId: manager.id, secretEncrypted: "encrypted-secret" },
    });
    const oauthAccount = await prisma.oAuthAccount.create({
      data: {
        userId: user.id,
        provider: "google",
        providerAccountId: "test-google-id",
      },
    });
    const session = await prisma.session.create({
      data: {
        id: "a".repeat(64),
        userId: user.id,
        expiresAt: new Date(Date.now() + 3_600_000),
      },
    });
    const authToken = await prisma.authToken.create({
      data: {
        userId: user.id,
        type: "email_verify",
        tokenHash: "b".repeat(64),
        expiresAt: new Date(Date.now() + 3_600_000),
      },
    });
    const order = await prisma.order.create({
      data: { userId: user.id, questionId: question.id, amount: 0 },
    });
    const payment = await prisma.payment.create({
      data: { orderId: order.id, gateway: "bkash", amount: 0 },
    });
    const takedown = await prisma.takedownRequest.create({
      data: {
        questionId: question.id,
        reporterEmail: "reporter@test.local",
        reason: "test reason",
      },
    });

    const reads = await Promise.all([
      prisma.faculty.findUnique({ where: { id: faculty.id } }),
      prisma.department.findUnique({ where: { id: department.id } }),
      prisma.program.findUnique({ where: { id: program.id } }),
      prisma.course.findUnique({ where: { id: course.id } }),
      prisma.courseOffering.findUnique({ where: { id: offering.id } }),
      prisma.exam.findUnique({ where: { id: exam.id } }),
      prisma.user.findUnique({ where: { id: user.id } }),
      prisma.question.findUnique({ where: { id: question.id } }),
      prisma.questionFile.findUnique({ where: { id: file.id } }),
      prisma.download.findUnique({ where: { id: download.id } }),
      prisma.siteSetting.findUnique({ where: { key: setting.key } }),
      prisma.auditLog.findUnique({ where: { id: audit.id } }),
      prisma.importJob.findUnique({ where: { id: importJob.id } }),
      prisma.managerDepartment.findUnique({
        where: { userId_departmentId: { userId: manager.id, departmentId: department.id } },
      }),
      prisma.twoFactor.findUnique({ where: { userId: twoFactor.userId } }),
      prisma.oAuthAccount.findUnique({ where: { id: oauthAccount.id } }),
      prisma.session.findUnique({ where: { id: session.id } }),
      prisma.authToken.findUnique({ where: { id: authToken.id } }),
      prisma.order.findUnique({ where: { id: order.id } }),
      prisma.payment.findUnique({ where: { id: payment.id } }),
      prisma.takedownRequest.findUnique({ where: { id: takedown.id } }),
    ]);

    for (const row of reads) {
      expect(row).not.toBeNull();
    }
    expect(reads.length).toBe(21);
  });
});
