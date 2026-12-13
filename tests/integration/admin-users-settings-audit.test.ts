import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ForbiddenError, ValidationError } from "@/server/errors/app-error";
import { getPrisma } from "@/server/db/client";
import { generatePublicId } from "@/lib/crypto";
import { canAccessRoute } from "@/server/policies/route-access-policy";
import { listAuditLogsForAdmin } from "@/server/services/audit-service";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  getManagerForAdmin,
  setManagerDepartmentsForAdmin,
} from "@/server/services/manager-service";
import {
  getSettingsForAdmin,
  updateDownloadSettingsForAdmin,
  updateGeneralSettingsForAdmin,
} from "@/server/services/settings-service";
import {
  changeUserRoleForAdmin,
  createManagerForAdmin,
  listUsersForAdmin,
  setUserActiveForAdmin,
} from "@/server/services/user-admin-service";

const describeDb = process.env.DATABASE_URL?.endsWith("_test") ? describe : describe.skip;

function sessionFor(user: {
  id: bigint;
  role: "super_admin" | "content_manager" | "student";
}): AdminAreaSession {
  return {
    user: {
      publicId: "TEST",
      name: "Test",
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

describeDb("users, managers, settings, audit (A8)", () => {
  let admin: AdminAreaSession;
  let manager: AdminAreaSession;
  let student: AdminAreaSession;
  let adminId: bigint;
  let managerId: bigint;
  let studentId: bigint;
  let departmentId: bigint;
  let createdManagerId: bigint | null = null;

  beforeAll(async () => {
    const suffix = `${Date.now()}`;
    const adminUser = await getPrisma().user.create({
      data: {
        publicId: generatePublicId(),
        email: "a8-admin-\@test.local",
        passwordHash: "x",
        role: "super_admin",
        name: "A8 Admin",
        emailVerifiedAt: new Date(),
      },
    });
    const managerUser = await getPrisma().user.create({
      data: {
        publicId: generatePublicId(),
        email: "a8-manager-\@test.local",
        passwordHash: "x",
        role: "content_manager",
        name: "A8 Manager",
        emailVerifiedAt: new Date(),
      },
    });
    const studentUser = await getPrisma().user.create({
      data: {
        publicId: generatePublicId(),
        email: "a8-student-\@test.local",
        passwordHash: "x",
        role: "student",
        name: "A8 Student",
        emailVerifiedAt: new Date(),
      },
    });

    adminId = adminUser.id;
    managerId = managerUser.id;
    studentId = studentUser.id;
    admin = sessionFor(adminUser);
    manager = sessionFor(managerUser);
    student = sessionFor(studentUser);

    const department = await getPrisma().department.create({
      data: {
        code: `A8${suffix.slice(-4)}`,
        slug: `a8-dept-${suffix}`,
        nameBn: "পরীক্ষা বিভাগ",
        nameEn: "Test Department",
        sortOrder: 999,
      },
    });
    departmentId = department.id;

    await getPrisma().session.create({
      data: {
        id: `a8-session-${suffix}`,
        userId: studentId,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
  });

  afterAll(async () => {
    await getPrisma().managerDepartment.deleteMany({
      where: {
        userId: { in: [managerId, studentId, ...(createdManagerId ? [createdManagerId] : [])] },
      },
    });
    await getPrisma().auditLog.deleteMany({ where: { actorId: adminId } });
    await getPrisma().session.deleteMany({ where: { userId: studentId } });
    await getPrisma().department.deleteMany({ where: { id: departmentId } });
    const ids = [adminId, managerId, studentId, ...(createdManagerId ? [createdManagerId] : [])];
    await getPrisma().user.deleteMany({ where: { id: { in: ids } } });
  });

  it("student/manager/guest cannot access users, managers, settings or audit", async () => {
    await expect(listUsersForAdmin(student, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listUsersForAdmin(manager, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getSettingsForAdmin(student)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getSettingsForAdmin(manager)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listAuditLogsForAdmin(manager, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getManagerForAdmin(student, managerId)).rejects.toBeInstanceOf(ForbiddenError);

    expect(canAccessRoute("guest", "GET", "/api/v1/admin/users")).toBe(false);
    expect(canAccessRoute("student", "GET", "/api/v1/admin/users")).toBe(false);
    expect(canAccessRoute("content_manager", "GET", "/api/v1/admin/managers")).toBe(false);
    expect(canAccessRoute("content_manager", "GET", "/api/v1/admin/settings")).toBe(false);
    expect(canAccessRoute("content_manager", "GET", "/api/v1/admin/audit")).toBe(false);
    expect(canAccessRoute("super_admin", "GET", "/api/v1/admin/users")).toBe(true);
  });

  it("only super_admin can create a manager and audit is written", async () => {
    await expect(
      createManagerForAdmin(manager, {
        name: "Nope",
        email: `a8-nope-${Date.now()}@test.local`,
        password: "password123",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const created = await createManagerForAdmin(admin, {
      name: "A8 New Manager",
      email: `a8-new-${Date.now()}@test.local`,
      password: "password123",
    });
    createdManagerId = BigInt(created.id);
    expect(created.role).toBe("content_manager");

    const audit = await getPrisma().auditLog.findFirst({
      where: { entityType: "user", entityId: created.id, action: "user.create_manager" },
    });
    expect(audit).not.toBeNull();
  });

  it("manager department assignment rejects non-manager users", async () => {
    await expect(
      setManagerDepartmentsForAdmin(admin, studentId, {
        departmentIds: [departmentId.toString()],
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    const result = await setManagerDepartmentsForAdmin(admin, managerId, {
      departmentIds: [departmentId.toString()],
    });
    expect(result.departmentIds).toContain(departmentId.toString());

    const detail = await getManagerForAdmin(admin, managerId);
    expect(detail.departmentIds).toContain(departmentId.toString());
  });

  it("exactly one super_admin is enforced (role change to super_admin is not offered)", async () => {
    // The role-change validator only allows student/content_manager, so a
    // second super_admin can never be created through this API.
    await expect(
      changeUserRoleForAdmin(admin, studentId, { role: "super_admin" }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(setUserActiveForAdmin(admin, adminId, { isActive: false })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(
      changeUserRoleForAdmin(admin, adminId, { role: "student" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("settings change writes audit with before/after values", async () => {
    const before = await getSettingsForAdmin(admin);
    const updated = await updateDownloadSettingsForAdmin(admin, {
      questionPrice: 10,
      dailyDownloadLimit: before.download.dailyDownloadLimit,
      maxUploadMb: before.download.maxUploadMb,
      watermarkText: before.download.watermarkText,
    });
    expect(updated.questionPrice).toBe(10);

    const audit = await getPrisma().auditLog.findFirst({
      where: {
        entityType: "site_setting",
        entityId: "download",
        action: "settings.download_update",
      },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).not.toBeNull();
    expect(audit?.afterData).toMatchObject({ question_price: 10 });

    // Restore.
    await updateDownloadSettingsForAdmin(admin, {
      questionPrice: before.download.questionPrice,
      dailyDownloadLimit: before.download.dailyDownloadLimit,
      maxUploadMb: before.download.maxUploadMb,
      watermarkText: before.download.watermarkText,
    });

    const general = await updateGeneralSettingsForAdmin(admin, {
      registrationOpen: before.general.registrationOpen,
      googleLoginEnabled: false,
    });
    expect(general.googleLoginEnabled).toBe(false);
  });

  it("audit list filters return matching rows with before/after data", async () => {
    const result = await listAuditLogsForAdmin(admin, {
      actorId: adminId.toString(),
      action: "settings.download_update",
      page: 1,
      pageSize: 5,
    });
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rows[0]?.action).toBe("settings.download_update");
    expect(result.rows[0]?.afterData).not.toBeNull();
  });

  it("blocking a user revokes all sessions", async () => {
    await setUserActiveForAdmin(admin, studentId, { isActive: false });
    const active = await getPrisma().session.count({
      where: { userId: studentId, revokedAt: null },
    });
    expect(active).toBe(0);

    await setUserActiveForAdmin(admin, studentId, { isActive: true });
  });

  it("no impersonate endpoint exists in route policy", () => {
    expect(canAccessRoute("super_admin", "POST", "/api/v1/admin/users/[id]/impersonate")).toBe(
      false,
    );
    expect(canAccessRoute("super_admin", "GET", "/api/v1/admin/impersonate")).toBe(false);
  });
});
