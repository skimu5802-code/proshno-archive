import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import { ForbiddenError, NotFoundError, ValidationError } from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as adminUsers from "@/server/repositories/admin-user-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { managerDepartmentsSchema } from "@/server/validators/admin-users";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

export async function listManagersForAdmin(session: AdminAreaSession, search: string) {
  requireSuperAdmin(session);
  const rows = await adminUsers.listManagers(search);
  return rows.map((row) => ({
    id: row.id.toString(),
    name: row.name,
    email: row.email,
    isActive: row.isActive,
    emailVerified: row.emailVerifiedAt !== null,
    createdAt: row.createdAt.toISOString(),
    departmentIds: row.userManagerDepartments.map((entry) => entry.departmentId.toString()),
    uploadedCount: row._count.uploadedQuestions,
  }));
}

export async function getManagerForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);
  const manager = await adminUsers.findManagerDetail(id);
  if (!manager) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  const [uploads, approvals, returns] = await adminUsers.countManagerActivity(id);
  return {
    id: manager.id.toString(),
    name: manager.name,
    email: manager.email,
    isActive: manager.isActive,
    emailVerified: manager.emailVerifiedAt !== null,
    createdAt: manager.createdAt.toISOString(),
    departmentIds: manager.userManagerDepartments.map((entry) => entry.departmentId.toString()),
    activity: { uploads, approvals, returns },
  };
}

export async function listManagerDepartmentsForAdmin(session: AdminAreaSession) {
  requireSuperAdmin(session);
  const rows = await adminUsers.listDepartmentsGrouped();
  return rows.map((row) => ({
    id: row.id.toString(),
    nameBn: row.nameBn,
    nameEn: row.nameEn,
    slug: row.slug,
    isActive: row.isActive,
    faculty: row.faculties
      ? {
          id: row.faculties.id.toString(),
          nameBn: row.faculties.nameBn,
          nameEn: row.faculties.nameEn,
          sortOrder: row.faculties.sortOrder,
        }
      : null,
  }));
}

export async function setManagerDepartmentsForAdmin(
  session: AdminAreaSession,
  managerId: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const parsed = managerDepartmentsSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const manager = await adminUsers.findUserRole(managerId);
  if (!manager) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  if (manager.role !== "content_manager") {
    throw new ValidationError(messages.adminManagers.onlyManager);
  }

  const departmentIds = [...new Set(parsed.data.departmentIds)].map((value) => BigInt(value));

  if (departmentIds.length > 0) {
    const departments = await getPrisma().department.findMany({
      where: { id: { in: departmentIds }, deletedAt: null },
      select: { id: true },
    });
    if (departments.length !== departmentIds.length) {
      throw new ValidationError(messages.adminManagers.departmentNotFound);
    }
  }

  const before = await getPrisma().managerDepartment.findMany({
    where: { userId: managerId },
    select: { departmentId: true },
  });
  const beforeIds = before.map((row) => row.departmentId.toString()).sort();

  await getPrisma().$transaction(async (tx) => {
    await tx.managerDepartment.deleteMany({ where: { userId: managerId } });
    if (departmentIds.length > 0) {
      await tx.managerDepartment.createMany({
        data: departmentIds.map((departmentId) => ({
          userId: managerId,
          departmentId,
          assignedBy: session.userId,
        })),
        skipDuplicates: true,
      });
    }
    await writeAudit(tx, {
      actorId: session.userId,
      action: "manager.departments_update",
      entityType: "user",
      entityId: managerId.toString(),
      beforeData: { departmentIds: beforeIds },
      afterData: { departmentIds: departmentIds.map((value) => value.toString()).sort() },
    });
  });

  return {
    id: managerId.toString(),
    departmentIds: departmentIds.map((value) => value.toString()),
  };
}
