// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ConflictError, ForbiddenError } from "@/server/errors/app-error";
import * as sessions from "@/server/repositories/session-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  createCourseForAdmin,
  deleteCourseForAdmin,
  listCoursesForAdmin,
} from "@/server/services/course-service";
import {
  createDepartmentForAdmin,
  deleteDepartmentForAdmin,
  setDepartmentActiveForAdmin,
} from "@/server/services/department-service";
import {
  createOfferingForAdmin,
  createOfferingsForAllDepartmentsForAdmin,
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

async function sessionFor(userId: bigint, role: "student" | "content_manager" | "super_admin") {
  const token = generateToken();
  await sessions.createSession({
    id: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  const session: AdminAreaSession = {
    user: {
      publicId: generatePublicId(),
      name: "Test",
      email: "test@test.local",
      phone: null,
      role,
      emailVerifiedAt: new Date(),
      id: BigInt(1),
      isActive: true,
      deletedAt: null,
    },
    userId,
    sessionId: hashToken(token),
  };
  return { token, session };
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

describe.skipIf(!isTestDatabase)("A3 departments/courses/offerings permissions", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw`
      TRUNCATE TABLE audit_logs, course_offerings, questions, courses, manager_departments,
        departments, faculties, programs, sessions, users CASCADE`;
  });

  it("rejects mutations from students, managers and guests", async () => {
    const student = await createUser("student");
    const manager = await createUser("content_manager");
    const { session: studentSession } = await sessionFor(student.id, "student");
    const { session: managerSession } = await sessionFor(manager.id, "content_manager");

    await expect(
      createDepartmentForAdmin(studentSession, departmentPayload("S1")),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createDepartmentForAdmin(managerSession, departmentPayload("M1")),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createCourseForAdmin(managerSession, { code: "ECO 101", nameBn: "অর্থনীতি", credit: 3 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(deleteCourseForAdmin(managerSession, 1n)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      setDepartmentActiveForAdmin(managerSession, 1n, { isActive: false }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createOfferingForAdmin(managerSession, 1n, {
        departmentId: "1",
        programId: "1",
        academicYear: 1,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects a duplicate normalized course code", async () => {
    const admin = await createUser("super_admin");
    const { session } = await sessionFor(admin.id, "super_admin");

    await createCourseForAdmin(session, { code: "ECO 101", nameBn: "অর্থনীতি", credit: 3 });
    await expect(
      createCourseForAdmin(session, { code: "eco-101", nameBn: "অন্য", credit: 3 }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      createCourseForAdmin(session, { code: "ECO101", nameBn: "অন্য", credit: 3 }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("expands all-departments offerings idempotently and writes audit rows", async () => {
    const admin = await createUser("super_admin");
    const { session } = await sessionFor(admin.id, "super_admin");

    const deptA = await createDepartmentForAdmin(session, departmentPayload("A1"));
    const deptB = await createDepartmentForAdmin(session, departmentPayload("B1"));
    const inactive = await createDepartmentForAdmin(session, {
      ...departmentPayload("C1"),
      isActive: false,
    });
    void inactive;

    const program = await getPrisma().program.create({
      data: {
        level: "honours",
        slug: "honours-test",
        nameBn: "অনার্স",
        nameEn: "Honours",
        durationYears: 4,
      },
    });

    const course = await createCourseForAdmin(session, {
      code: "ACC 101",
      nameBn: "হিসাববিজ্ঞান",
      credit: 3,
    });

    const first = await createOfferingsForAllDepartmentsForAdmin(session, course.id, {
      programId: program.id.toString(),
      academicYear: 1,
      semester: null,
      syllabusSession: null,
    });
    expect(first.createdCount).toBe(2);
    expect(first.skippedCount).toBe(0);

    const second = await createOfferingsForAllDepartmentsForAdmin(session, course.id, {
      programId: program.id.toString(),
      academicYear: 1,
      semester: null,
      syllabusSession: null,
    });
    expect(second.createdCount).toBe(0);
    expect(second.skippedCount).toBe(2);

    const offeringCount = await getPrisma().courseOffering.count({
      where: { courseId: course.id, deletedAt: null },
    });
    expect(offeringCount).toBe(2);

    const audits = await getPrisma().auditLog.findMany({
      where: { actorId: admin.id, entityType: "course_offering", action: "offering.create" },
    });
    expect(audits).toHaveLength(2);
    expect(audits[0]?.afterData).toMatchObject({ courseId: course.id.toString() });
    void deptA;
    void deptB;
  });

  it("writes an audit row for department create and soft delete", async () => {
    const admin = await createUser("super_admin");
    const { session } = await sessionFor(admin.id, "super_admin");

    const department = await createDepartmentForAdmin(session, departmentPayload("D1"));
    await deleteDepartmentForAdmin(session, department.id);

    const audits = await getPrisma().auditLog.findMany({
      where: { actorId: admin.id, entityType: "department" },
      orderBy: { createdAt: "asc" },
    });
    expect(audits.map((row) => row.action)).toEqual(["department.create", "department.delete"]);

    const stored = await getPrisma().department.findUnique({ where: { id: department.id } });
    expect(stored?.deletedAt).not.toBeNull();
  });

  it("blocks deleting a course that has questions", async () => {
    const admin = await createUser("super_admin");
    const { session } = await sessionFor(admin.id, "super_admin");

    const course = await createCourseForAdmin(session, {
      code: "MGT 101",
      nameBn: "ব্যবস্থাপনা",
      credit: 3,
    });
    const exam = await getPrisma().exam.create({ data: { examYear: 2024 } });
    await getPrisma().question.create({
      data: {
        courseId: course.id,
        examId: exam.id,
        slug: "mgt-101-2024",
        status: "draft",
        uploadedBy: admin.id,
      },
    });

    await expect(deleteCourseForAdmin(session, course.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("limits a manager course list to their assigned departments", async () => {
    const admin = await createUser("super_admin");
    const manager = await createUser("content_manager");
    const { session: adminSession } = await sessionFor(admin.id, "super_admin");
    const { session: managerSession } = await sessionFor(manager.id, "content_manager");

    const deptA = await createDepartmentForAdmin(adminSession, departmentPayload("MA"));
    const deptB = await createDepartmentForAdmin(adminSession, departmentPayload("MB"));
    await getPrisma().managerDepartment.create({
      data: { userId: manager.id, departmentId: deptA.id },
    });

    const program = await getPrisma().program.create({
      data: {
        level: "honours",
        slug: "honours-manager-test",
        nameBn: "অনার্স",
        nameEn: "Honours",
        durationYears: 4,
      },
    });
    const courseA = await createCourseForAdmin(adminSession, { code: "ECO 201", credit: 3 });
    const courseB = await createCourseForAdmin(adminSession, { code: "ECO 202", credit: 3 });
    await createOfferingForAdmin(adminSession, courseA.id, {
      departmentId: deptA.id.toString(),
      programId: program.id.toString(),
      academicYear: 2,
    });
    await createOfferingForAdmin(adminSession, courseB.id, {
      departmentId: deptB.id.toString(),
      programId: program.id.toString(),
      academicYear: 2,
    });

    const result = await listCoursesForAdmin(managerSession, {
      search: "",
      noOfferings: false,
      page: 1,
      pageSize: 20,
    });
    expect(result.rows.map((row) => row.code)).toEqual(["ECO 201"]);
    expect(result.total).toBe(1);

    await expect(
      listCoursesForAdmin(
        { ...managerSession, user: { ...managerSession.user, role: "student" } },
        { search: "", noOfferings: false, page: 1, pageSize: 20 },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      listCoursesForAdmin(
        { ...managerSession, user: { ...managerSession.user, role: "student" }, userId: 0n },
        { search: "", noOfferings: false, page: 1, pageSize: 20 },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
