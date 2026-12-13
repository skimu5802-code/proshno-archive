import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as departments from "@/server/repositories/department-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  departmentActiveSchema,
  departmentInputSchema,
  facultyInputSchema,
  type DepartmentInput,
  type FacultyInput,
} from "@/server/validators/department";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseDepartmentInput(input: unknown): DepartmentInput {
  const parsed = departmentInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function toAuditData(row: {
  code: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
  isActive: boolean;
  facultyId: bigint | null;
}) {
  return {
    code: row.code,
    slug: row.slug,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    facultyId: row.facultyId?.toString() ?? null,
  };
}

export async function listDepartmentsForAdmin(session: AdminAreaSession, search: string) {
  requireSuperAdmin(session);
  return departments.listDepartments(search);
}

export async function listFacultiesForAdmin(session: AdminAreaSession) {
  requireSuperAdmin(session);
  return departments.listFaculties();
}

export async function createFacultyForAdmin(session: AdminAreaSession, input: unknown) {
  requireSuperAdmin(session);
  const parsed = facultyInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: FacultyInput = parsed.data;

  const existing = await departments.findFacultyBySlug(data.slug);
  if (existing) {
    throw new ConflictError(messages.adminDepartments.facultySlugTaken);
  }

  return getPrisma().$transaction(async (tx) => {
    const faculty = await tx.faculty.create({
      data: {
        slug: data.slug,
        nameBn: data.nameBn,
        nameEn: data.nameEn,
        sortOrder: data.sortOrder,
      },
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "faculty.create",
      entityType: "faculty",
      entityId: faculty.id.toString(),
      afterData: {
        slug: faculty.slug,
        nameBn: faculty.nameBn,
        nameEn: faculty.nameEn,
        sortOrder: faculty.sortOrder,
      },
    });
    return faculty;
  });
}

export async function createDepartmentForAdmin(session: AdminAreaSession, input: unknown) {
  requireSuperAdmin(session);
  const data = parseDepartmentInput(input);

  const facultyId = data.facultyId ? BigInt(data.facultyId) : null;
  if (facultyId && !(await departments.findFacultyById(facultyId))) {
    throw new ValidationError(messages.adminDepartments.facultyNotFound);
  }
  if (await departments.findDepartmentBySlug(data.slug)) {
    throw new ConflictError(messages.adminDepartments.slugTaken);
  }
  if (await departments.findDepartmentByCode(data.code)) {
    throw new ConflictError(messages.adminDepartments.codeTaken);
  }

  return getPrisma().$transaction(async (tx) => {
    const department = await departments.createDepartmentRecord(tx, {
      facultyId,
      code: data.code,
      slug: data.slug,
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "department.create",
      entityType: "department",
      entityId: department.id.toString(),
      afterData: toAuditData(department),
    });
    return department;
  });
}

export async function updateDepartmentForAdmin(
  session: AdminAreaSession,
  id: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const data = parseDepartmentInput(input);

  const existing = await departments.findDepartmentById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminDepartments.notFound);
  }

  const facultyId = data.facultyId ? BigInt(data.facultyId) : null;
  if (facultyId && !(await departments.findFacultyById(facultyId))) {
    throw new ValidationError(messages.adminDepartments.facultyNotFound);
  }
  const slugOwner = await departments.findDepartmentBySlug(data.slug);
  if (slugOwner && slugOwner.id !== id) {
    throw new ConflictError(messages.adminDepartments.slugTaken);
  }
  const codeOwner = await departments.findDepartmentByCode(data.code);
  if (codeOwner && codeOwner.id !== id) {
    throw new ConflictError(messages.adminDepartments.codeTaken);
  }

  return getPrisma().$transaction(async (tx) => {
    const department = await departments.updateDepartmentRecord(tx, id, {
      facultyId,
      code: data.code,
      slug: data.slug,
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "department.update",
      entityType: "department",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(department),
    });
    return department;
  });
}

export async function setDepartmentActiveForAdmin(
  session: AdminAreaSession,
  id: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const parsed = departmentActiveSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const existing = await departments.findDepartmentById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminDepartments.notFound);
  }

  return getPrisma().$transaction(async (tx) => {
    const department = await departments.setDepartmentActive(tx, id, parsed.data.isActive);
    await writeAudit(tx, {
      actorId: session.userId,
      action: parsed.data.isActive ? "department.activate" : "department.deactivate",
      entityType: "department",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(department),
    });
    return department;
  });
}

export async function deleteDepartmentForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);

  const existing = await departments.findDepartmentById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminDepartments.notFound);
  }

  return getPrisma().$transaction(async (tx) => {
    const department = await departments.softDeleteDepartment(tx, id, new Date());
    await writeAudit(tx, {
      actorId: session.userId,
      action: "department.delete",
      entityType: "department",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: { deletedAt: department.deletedAt?.toISOString() ?? null },
    });
    return department;
  });
}

export async function getDepartmentImpactForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);
  const impact = await departments.countDepartmentImpact(id);
  if (!impact) {
    throw new NotFoundError(messages.adminDepartments.notFound);
  }
  return {
    offerings: impact._count.courseOfferings,
    managers: impact._count.managerDepartments,
    students: impact._count.users,
  };
}
