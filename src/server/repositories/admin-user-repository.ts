import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import type { UserListQuery } from "@/server/validators/admin-users";

const userListSelect = {
  id: true,
  publicId: true,
  name: true,
  email: true,
  role: true,
  emailVerifiedAt: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  twoFactor: { select: { enabledAt: true } },
  _count: { select: { downloads: true, uploadedQuestions: true } },
} as const;

export function listUsersForAdmin(query: UserListQuery) {
  const term = query.search?.trim() ?? "";
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(term
      ? {
          OR: [
            { name: { contains: term, mode: "insensitive" as const } },
            { email: { contains: term, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(query.role ? { role: query.role } : {}),
    ...(query.verified === "yes" ? { emailVerifiedAt: { not: null } } : {}),
    ...(query.verified === "no" ? { emailVerifiedAt: null } : {}),
    ...(query.active === "yes" ? { isActive: true } : {}),
    ...(query.active === "no" ? { isActive: false } : {}),
  };

  return Promise.all([
    getPrisma().user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: userListSelect,
    }),
    getPrisma().user.count({ where }),
  ]);
}

export function findUserForAdmin(id: bigint) {
  return getPrisma().user.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      publicId: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      emailVerifiedAt: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      departmentId: true,
      academicYear: true,
      collegeName: true,
      twoFactor: { select: { enabledAt: true } },
      userManagerDepartments: {
        select: { departmentId: true },
      },
      _count: { select: { downloads: true, uploadedQuestions: true } },
    },
  });
}

export function findUserRole(id: bigint) {
  return getPrisma().user.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      role: true,
      isActive: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
    },
  });
}

export function countDownloadsToday(userId: bigint, since: Date) {
  return getPrisma().download.count({ where: { userId, createdAt: { gte: since } } });
}

export function countDownloadsTodayForUsers(userIds: bigint[], since: Date) {
  return getPrisma().download.groupBy({
    by: ["userId"],
    where: { userId: { in: userIds }, createdAt: { gte: since } },
    _count: { _all: true },
  });
}

export function listManagers(search: string) {
  const term = search.trim();
  return getPrisma().user.findMany({
    where: {
      deletedAt: null,
      role: "content_manager",
      ...(term
        ? {
            OR: [
              { name: { contains: term, mode: "insensitive" as const } },
              { email: { contains: term, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      emailVerifiedAt: true,
      createdAt: true,
      userManagerDepartments: { select: { departmentId: true } },
      _count: { select: { uploadedQuestions: true } },
    },
  });
}

export function findManagerDetail(id: bigint) {
  return getPrisma().user.findFirst({
    where: { id, deletedAt: null, role: "content_manager" },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      emailVerifiedAt: true,
      createdAt: true,
      userManagerDepartments: { select: { departmentId: true } },
      _count: { select: { uploadedQuestions: true } },
    },
  });
}

export function countManagerActivity(userId: bigint) {
  const prisma = getPrisma();
  return Promise.all([
    prisma.question.count({ where: { uploadedBy: userId, deletedAt: null } }),
    prisma.question.count({
      where: { uploadedBy: userId, status: "published", deletedAt: null },
    }),
    prisma.question.count({
      where: { uploadedBy: userId, status: "rejected", deletedAt: null },
    }),
  ]);
}

export function listDepartmentsGrouped() {
  return getPrisma().department.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: {
      id: true,
      nameBn: true,
      nameEn: true,
      slug: true,
      isActive: true,
      facultyId: true,
      faculties: {
        select: { id: true, nameBn: true, nameEn: true, sortOrder: true },
      },
    },
  });
}

export function listAuditLogs(query: {
  actorId?: bigint;
  action?: string;
  entityType?: string;
  from?: Date;
  to?: Date;
  page: number;
  pageSize: number;
}) {
  const where: Prisma.AuditLogWhereInput = {
    ...(query.actorId ? { actorId: query.actorId } : {}),
    ...(query.action ? { action: query.action } : {}),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  return Promise.all([
    getPrisma().auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        actorId: true,
        action: true,
        entityType: true,
        entityId: true,
        beforeData: true,
        afterData: true,
        ipHash: true,
        createdAt: true,
        users: { select: { id: true, name: true, role: true } },
      },
    }),
    getPrisma().auditLog.count({ where }),
  ]);
}

export function listAuditActors() {
  return getPrisma().user.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true, role: true },
    take: 500,
  });
}

export function listAuditActions() {
  return getPrisma().auditLog.groupBy({
    by: ["action"],
    orderBy: { action: "asc" },
  });
}

export function listAuditEntityTypes() {
  return getPrisma().auditLog.groupBy({
    by: ["entityType"],
    orderBy: { entityType: "asc" },
  });
}
