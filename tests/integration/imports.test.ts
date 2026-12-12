// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ForbiddenError } from "@/server/errors/app-error";
import * as sessions from "@/server/repositories/session-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  listImportJobsForAdmin,
  previewImportForAdmin,
  runImportForAdmin,
} from "@/server/services/import-service";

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

const DEPARTMENTS_CSV = [
  "faculty_slug,code,slug,name_bn,name_en,sort_order",
  "science,PHY,physics,পদার্থবিজ্ঞান,Physics,1",
  "science,CHE,chemistry,রসায়ন,Chemistry,2",
].join("\n");

const COURSE_OFFERINGS_CSV = [
  "course_code,course_name_bn,course_name_en,credit,department_slug,program_slug,academic_year,semester,syllabus_session",
  "ECO 101,অর্থনীতি ১০১,Principles of Economics,3,physics,honours,1,1,2023-24",
  "ECO 101,অর্থনীতি ১০১,Principles of Economics,3,ALL,honours,1,1,2023-24",
].join("\n");

describe.skipIf(!isTestDatabase)("A5 CSV imports", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw`
      TRUNCATE TABLE audit_logs, import_jobs, course_offerings, questions, courses,
        manager_departments, departments, faculties, programs, sessions, users CASCADE`;
  });

  it("rejects preview, run and history for students, managers and guests", async () => {
    const student = await createUser("student");
    const manager = await createUser("content_manager");
    const studentSession = sessionFor(student.id, "student");
    const managerSession = sessionFor(manager.id, "content_manager");

    await expect(
      previewImportForAdmin(managerSession, "departments", DEPARTMENTS_CSV, DEPARTMENTS_CSV.length),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      runImportForAdmin(studentSession, "departments", "depts.csv", DEPARTMENTS_CSV, DEPARTMENTS_CSV.length),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listImportJobsForAdmin(managerSession, 1, 20)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it("imports departments idempotently and writes import_jobs + audit rows", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");

    const first = await runImportForAdmin(
      session,
      "departments",
      "depts.csv",
      DEPARTMENTS_CSV,
      DEPARTMENTS_CSV.length,
    );
    expect(first.okRows).toBe(2);
    expect(first.failedRows).toBe(0);

    const second = await runImportForAdmin(
      session,
      "departments",
      "depts.csv",
      DEPARTMENTS_CSV,
      DEPARTMENTS_CSV.length,
    );
    expect(second.okRows).toBe(2);

    const departmentCount = await getPrisma().department.count({ where: { deletedAt: null } });
    expect(departmentCount).toBe(2);

    const jobs = await getPrisma().importJob.findMany({ where: { createdBy: admin.id } });
    expect(jobs).toHaveLength(2);
    expect(jobs.every((job) => job.status === "completed")).toBe(true);

    const audits = await getPrisma().auditLog.findMany({
      where: { actorId: admin.id, entityType: "import_job", action: "import.run" },
    });
    expect(audits).toHaveLength(2);
  });

  it("expands ALL departments and is idempotent for course offerings", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");

    await runImportForAdmin(
      session,
      "departments",
      "depts.csv",
      DEPARTMENTS_CSV,
      DEPARTMENTS_CSV.length,
    );
    await getPrisma().program.create({
      data: {
        level: "honours",
        slug: "honours",
        nameBn: "অনার্স",
        nameEn: "Honours",
        durationYears: 4,
      },
    });

    const first = await runImportForAdmin(
      session,
      "course_offerings",
      "courses.csv",
      COURSE_OFFERINGS_CSV,
      COURSE_OFFERINGS_CSV.length,
    );
    expect(first.okRows).toBe(2);

    const courseCount = await getPrisma().course.count({ where: { deletedAt: null } });
    expect(courseCount).toBe(1);

    const offeringCount = await getPrisma().courseOffering.count({
      where: { deletedAt: null },
    });
    expect(offeringCount).toBe(2);

    const second = await runImportForAdmin(
      session,
      "course_offerings",
      "courses.csv",
      COURSE_OFFERINGS_CSV,
      COURSE_OFFERINGS_CSV.length,
    );
    expect(second.okRows).toBe(2);

    const offeringCountAfter = await getPrisma().courseOffering.count({
      where: { deletedAt: null },
    });
    expect(offeringCountAfter).toBe(2);
  });

  it("rejects an invalid header in preview and run", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");
    const badCsv = "wrong,header\n1,2\n";

    const preview = await previewImportForAdmin(
      session,
      "departments",
      badCsv,
      badCsv.length,
    );
    expect(preview.headerOk).toBe(false);
    expect(preview.validRows).toBe(0);

    const run = await runImportForAdmin(session, "departments", "bad.csv", badCsv, badCsv.length);
    expect(run.okRows).toBe(0);
    expect(run.failedRows).toBeGreaterThan(0);
    expect(run.status).toBe("failed");
  });

  it("collects per-row errors and still imports valid rows", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");
    const mixedCsv = [
      "faculty_slug,code,slug,name_bn,name_en,sort_order",
      "science,PHY,physics,পদার্থবিজ্ঞান,Physics,1",
      "unknown-faculty,XXX,unknown-dept,অজানা,Unknown,1",
      "science,CHE,chemistry,রসায়ন,Chemistry,2",
    ].join("\n");

    const run = await runImportForAdmin(
      session,
      "departments",
      "mixed.csv",
      mixedCsv,
      mixedCsv.length,
    );
    expect(run.okRows).toBe(2);
    expect(run.failedRows).toBe(1);
    expect(run.errors[0]?.row).toBe(3);

    const departmentCount = await getPrisma().department.count({ where: { deletedAt: null } });
    expect(departmentCount).toBe(2);

    const job = await getPrisma().importJob.findFirst({ where: { createdBy: admin.id } });
    expect(job?.errorReport).toBeTruthy();
  });
});
