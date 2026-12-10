// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ConflictError, ForbiddenError } from "@/server/errors/app-error";
import * as sessions from "@/server/repositories/session-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  createCourseForAdmin,
} from "@/server/services/course-service";
import { createDepartmentForAdmin } from "@/server/services/department-service";
import {
  createOfferingForAdmin,
  createOfferingsBulkForAdmin,
  getOfferingMatrixForAdmin,
} from "@/server/services/offering-service";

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

const departmentPayload = (suffix: string) => ({
  facultyId: null,
  code: `D${suffix.replace(/[^A-Z0-9]/gi, "")}`,
  slug: `dept-${suffix.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  nameBn: `বিভাগ ${suffix}`,
  nameEn: `Department ${suffix}`,
  sortOrder: 1,
  isActive: true,
});

async function seedProgram(slug: string) {
  return getPrisma().program.create({
    data: {
      level: "honours",
      slug,
      nameBn: "অনার্স",
      nameEn: "Honours",
      durationYears: 4,
    },
  });
}

describe.skipIf(!isTestDatabase)("A4 offerings matrix", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw`
      TRUNCATE TABLE audit_logs, course_offerings, questions, courses, manager_departments,
        departments, faculties, programs, sessions, users CASCADE`;
  });

  it("rejects matrix read and bulk mutations from students, managers and guests", async () => {
    const student = await createUser("student");
    const manager = await createUser("content_manager");
    const studentSession = sessionFor(student.id, "student");
    const managerSession = sessionFor(manager.id, "content_manager");

    await expect(
      getOfferingMatrixForAdmin(managerSession, { page: 1, pageSize: 25 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      getOfferingMatrixForAdmin(studentSession, { page: 1, pageSize: 25 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createOfferingsBulkForAdmin(managerSession, {
        courseIds: ["1"],
        departmentIds: ["1"],
        programId: "1",
        academicYear: 1,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createOfferingsBulkForAdmin(studentSession, {
        courseIds: ["1"],
        departmentIds: ["1"],
        programId: "1",
        academicYear: 1,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("bulk add is idempotent and writes one audit row per created offering", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");

    const deptA = await createDepartmentForAdmin(session, departmentPayload("A1"));
    const deptB = await createDepartmentForAdmin(session, departmentPayload("B1"));
    const program = await seedProgram("honours-bulk-test");
    const courseA = await createCourseForAdmin(session, { code: "ECO 301", credit: 3 });
    const courseB = await createCourseForAdmin(session, { code: "ECO 302", credit: 3 });

    const payload = {
      courseIds: [courseA.id.toString(), courseB.id.toString()],
      departmentIds: [deptA.id.toString(), deptB.id.toString()],
      programId: program.id.toString(),
      academicYear: 3,
      semester: null,
      syllabusSession: null,
    };

    const first = await createOfferingsBulkForAdmin(session, payload);
    expect(first.createdCount).toBe(4);
    expect(first.skippedCount).toBe(0);

    const second = await createOfferingsBulkForAdmin(session, payload);
    expect(second.createdCount).toBe(0);
    expect(second.skippedCount).toBe(4);

    const offeringCount = await getPrisma().courseOffering.count({
      where: { deletedAt: null },
    });
    expect(offeringCount).toBe(4);

    const audits = await getPrisma().auditLog.findMany({
      where: { actorId: admin.id, entityType: "course_offering", action: "offering.create" },
    });
    expect(audits).toHaveLength(4);
  });

  it("rejects a duplicate cell offering", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");

    const dept = await createDepartmentForAdmin(session, departmentPayload("D1"));
    const program = await seedProgram("honours-dup-test");
    const course = await createCourseForAdmin(session, { code: "ACC 301", credit: 3 });

    await createOfferingForAdmin(session, course.id, {
      departmentId: dept.id.toString(),
      programId: program.id.toString(),
      academicYear: 3,
    });

    await expect(
      createOfferingForAdmin(session, course.id, {
        departmentId: dept.id.toString(),
        programId: program.id.toString(),
        academicYear: 3,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("matrix filters return only matching cells", async () => {
    const admin = await createUser("super_admin");
    const session = sessionFor(admin.id, "super_admin");

    const faculty = await getPrisma().faculty.create({
      data: { slug: "science-test", nameBn: "বিজ্ঞান অনুষদ", nameEn: "Science", sortOrder: 1 },
    });
    const deptInFaculty = await createDepartmentForAdmin(session, {
      ...departmentPayload("F1"),
      facultyId: faculty.id.toString(),
    });
    const deptOther = await createDepartmentForAdmin(session, departmentPayload("F2"));
    const program = await seedProgram("honours-filter-test");
    const course = await createCourseForAdmin(session, { code: "CSE 301", credit: 3 });

    await createOfferingForAdmin(session, course.id, {
      departmentId: deptInFaculty.id.toString(),
      programId: program.id.toString(),
      academicYear: 3,
    });
    await createOfferingForAdmin(session, course.id, {
      departmentId: deptOther.id.toString(),
      programId: program.id.toString(),
      academicYear: 1,
    });

    const byFaculty = await getOfferingMatrixForAdmin(session, {
      facultyId: faculty.id,
      page: 1,
      pageSize: 25,
    });
    expect(byFaculty.departments.map((d) => d.id)).toEqual([deptInFaculty.id]);
    expect(byFaculty.rows[0]?.courseOfferings).toHaveLength(2);

    const byYear = await getOfferingMatrixForAdmin(session, {
      academicYear: 3,
      page: 1,
      pageSize: 25,
    });
    expect(byYear.rows).toHaveLength(1);
    expect(byYear.rows[0]?.courseOfferings).toHaveLength(1);
    expect(byYear.rows[0]?.courseOfferings[0]?.academicYear).toBe(3);

    const byProgram = await getOfferingMatrixForAdmin(session, {
      programId: program.id,
      page: 1,
      pageSize: 25,
    });
    expect(byProgram.rows).toHaveLength(1);
    expect(byProgram.rows[0]?.courseOfferings).toHaveLength(2);
  });
});
