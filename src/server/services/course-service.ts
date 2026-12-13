import { Prisma } from "@/generated/prisma/client";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as courses from "@/server/repositories/course-repository";
import * as departments from "@/server/repositories/department-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { normalizeCourseCode } from "@/server/validators/course-code";
import { courseInputSchema, type CourseInput } from "@/server/validators/course";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseCourseInput(input: unknown): CourseInput {
  const parsed = courseInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function toAuditData(row: {
  code: string;
  nameBn: string | null;
  nameEn: string | null;
  credit: Prisma.Decimal | null;
}) {
  return {
    code: row.code,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
    credit: row.credit?.toString() ?? null,
  };
}

export interface CourseListQuery {
  search: string;
  departmentId?: bigint;
  programId?: bigint;
  academicYear?: number;
  noOfferings: boolean;
  page: number;
  pageSize: number;
}

/**
 * Super admin sees every course. A content manager sees only courses offered
 * in their assigned departments (read-only; mutations still require super admin).
 */
export async function listCoursesForAdmin(session: AdminAreaSession, query: CourseListQuery) {
  if (session.user.role !== "super_admin" && session.user.role !== "content_manager") {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  let departmentIds: bigint[] | undefined;
  if (session.user.role === "content_manager") {
    const assigned = await getPrisma().managerDepartment.findMany({
      where: { userId: session.userId },
      select: { departmentId: true },
    });
    departmentIds = assigned.map((row) => row.departmentId);
    // A manager must never see orphan courses or courses outside their scope,
    // even when they pass noOfferings=1 or a foreign departmentId.
    if (query.noOfferings) {
      return { rows: [], total: 0, page: query.page, pageSize: query.pageSize };
    }
    if (query.departmentId && !departmentIds.includes(query.departmentId)) {
      return { rows: [], total: 0, page: query.page, pageSize: query.pageSize };
    }
  }

  const [rows, total] = await courses.listCourses({ ...query, departmentIds });
  return { rows, total, page: query.page, pageSize: query.pageSize };
}

export async function listProgramsForAdmin(session: AdminAreaSession) {
  if (session.user.role !== "super_admin" && session.user.role !== "content_manager") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  return courses.listPrograms();
}

export async function listActiveDepartmentsForAdmin(session: AdminAreaSession) {
  if (session.user.role !== "super_admin" && session.user.role !== "content_manager") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  return departments.listActiveDepartments();
}

export async function getCourseForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);
  const course = await courses.findCourseById(id);
  if (!course) {
    throw new NotFoundError(messages.adminCourses.notFound);
  }
  return course;
}

/** Live duplicate check for the course sheet (normalized code). */
export async function findCourseByCodeForAdmin(session: AdminAreaSession, code: string) {
  requireSuperAdmin(session);
  const normalized = normalizeCourseCode(code);
  if (!normalized) {
    return null;
  }
  return courses.findCourseByNormalizedCode(normalized);
}

export async function createCourseForAdmin(session: AdminAreaSession, input: unknown) {
  requireSuperAdmin(session);
  const data = parseCourseInput(input);
  const normalized = normalizeCourseCode(data.code);

  const existing = await courses.findCourseByNormalizedCode(normalized);
  if (existing) {
    throw new ConflictError(messages.adminCourses.duplicateCode, {
      existingCourseId: existing.id.toString(),
      existingCode: existing.code,
    });
  }

  return getPrisma().$transaction(async (tx) => {
    const course = await courses.createCourseRecord(tx, {
      code: data.code.trim(),
      nameBn: data.nameBn?.trim() ? data.nameBn.trim() : null,
      nameEn: data.nameEn?.trim() ? data.nameEn.trim() : null,
      credit: data.credit != null ? new Prisma.Decimal(data.credit) : null,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "course.create",
      entityType: "course",
      entityId: course.id.toString(),
      afterData: toAuditData(course),
    });
    return course;
  });
}

export async function updateCourseForAdmin(session: AdminAreaSession, id: bigint, input: unknown) {
  requireSuperAdmin(session);
  const data = parseCourseInput(input);

  const existing = await courses.findCourseById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminCourses.notFound);
  }

  const normalized = normalizeCourseCode(data.code);
  const duplicate = await courses.findCourseByNormalizedCode(normalized);
  if (duplicate && duplicate.id !== id) {
    throw new ConflictError(messages.adminCourses.duplicateCode, {
      existingCourseId: duplicate.id.toString(),
      existingCode: duplicate.code,
    });
  }

  return getPrisma().$transaction(async (tx) => {
    const course = await courses.updateCourseRecord(tx, id, {
      code: data.code.trim(),
      nameBn: data.nameBn?.trim() ? data.nameBn.trim() : null,
      nameEn: data.nameEn?.trim() ? data.nameEn.trim() : null,
      credit: data.credit != null ? new Prisma.Decimal(data.credit) : null,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "course.update",
      entityType: "course",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(course),
    });
    return course;
  });
}

export async function deleteCourseForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);

  const existing = await courses.findCourseById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminCourses.notFound);
  }

  const questionCount = await courses.countCourseQuestions(id);
  if (questionCount > 0) {
    throw new ConflictError(messages.adminCourses.hasQuestions, { questionCount });
  }

  return getPrisma().$transaction(async (tx) => {
    const course = await courses.softDeleteCourse(tx, id, new Date());
    await writeAudit(tx, {
      actorId: session.userId,
      action: "course.delete",
      entityType: "course",
      entityId: id.toString(),
      beforeData: toAuditData(existing),
      afterData: { deletedAt: course.deletedAt?.toISOString() ?? null },
    });
    return course;
  });
}
