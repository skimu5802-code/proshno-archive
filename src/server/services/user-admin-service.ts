import { hash } from "@node-rs/argon2";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as adminUsers from "@/server/repositories/admin-user-repository";
import * as sessions from "@/server/repositories/session-repository";
import * as users from "@/server/repositories/user-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { uniquePublicId } from "@/server/services/auth-service";
import {
  managerCreateSchema,
  userBlockSchema,
  userListQuerySchema,
  userRoleChangeSchema,
  type UserListQuery,
} from "@/server/validators/admin-users";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseUserListQuery(input: unknown): UserListQuery {
  const parsed = userListQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function startOfToday(now: Date): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start;
}

function toUserAuditData(row: {
  id: bigint;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  emailVerifiedAt: Date | null;
}) {
  return {
    id: row.id.toString(),
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.isActive,
    emailVerified: row.emailVerifiedAt !== null,
  };
}

export async function listUsersForAdmin(
  session: AdminAreaSession,
  input: unknown,
  now: Date = new Date(),
) {
  requireSuperAdmin(session);
  const query = parseUserListQuery(input);
  const [rows, total] = await adminUsers.listUsersForAdmin(query);
  const todayStart = startOfToday(now);
  const ids = rows.map((row) => row.id);
  const todayCounts =
    ids.length > 0 ? await adminUsers.countDownloadsTodayForUsers(ids, todayStart) : [];
  const todayByUser = new Map(
    todayCounts.map((entry) => [entry.userId.toString(), entry._count._all]),
  );

  return {
    rows: rows.map((row) => ({
      id: row.id.toString(),
      publicId: row.publicId,
      name: row.name,
      email: row.email,
      role: row.role,
      emailVerified: row.emailVerifiedAt !== null,
      emailVerifiedAt: row.emailVerifiedAt?.toISOString() ?? null,
      isActive: row.isActive,
      lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      hasTwoFactor: row.twoFactor?.enabledAt != null,
      downloadsToday: todayByUser.get(row.id.toString()) ?? 0,
      totalDownloads: row._count.downloads,
      uploadedCount: row._count.uploadedQuestions,
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getUserForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);
  const user = await adminUsers.findUserForAdmin(id);
  if (!user) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  const todayStart = startOfToday(new Date());
  const downloadsToday = await adminUsers.countDownloadsToday(id, todayStart);
  return {
    id: user.id.toString(),
    publicId: user.publicId,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerified: user.emailVerifiedAt !== null,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    departmentId: user.departmentId?.toString() ?? null,
    academicYear: user.academicYear,
    collegeName: user.collegeName,
    hasTwoFactor: user.twoFactor?.enabledAt != null,
    managerDepartmentIds: user.userManagerDepartments.map((row) => row.departmentId.toString()),
    downloadsToday,
    totalDownloads: user._count.downloads,
    uploadedCount: user._count.uploadedQuestions,
  };
}

export async function createManagerForAdmin(session: AdminAreaSession, input: unknown) {
  requireSuperAdmin(session);
  const parsed = managerCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const existing = await users.findUserByEmail(parsed.data.email);
  if (existing) {
    throw new ConflictError(messages.errors.emailExists);
  }

  const passwordHash = await hash(parsed.data.password);
  const publicId = await uniquePublicId();
  const now = new Date();

  const created = await getPrisma().$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        publicId,
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        role: "content_manager",
        emailVerifiedAt: now,
      },
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "user.create_manager",
      entityType: "user",
      entityId: user.id.toString(),
      afterData: {
        id: user.id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        emailVerified: true,
      },
    });
    return user;
  });

  return {
    id: created.id.toString(),
    name: created.name,
    email: created.email,
    role: created.role,
  };
}

export async function setUserActiveForAdmin(session: AdminAreaSession, id: bigint, input: unknown) {
  requireSuperAdmin(session);
  const parsed = userBlockSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const existing = await adminUsers.findUserRole(id);
  if (!existing) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  if (existing.role === "super_admin") {
    throw new ForbiddenError(messages.adminUsers.superAdminReadOnly);
  }
  if (existing.isActive === parsed.data.isActive) {
    return { id: id.toString(), isActive: existing.isActive };
  }

  const now = new Date();
  await getPrisma().$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
    });
    if (!parsed.data.isActive) {
      await tx.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: now },
      });
    }
    await writeAudit(tx, {
      actorId: session.userId,
      action: parsed.data.isActive ? "user.unblock" : "user.block",
      entityType: "user",
      entityId: id.toString(),
      beforeData: toUserAuditData(existing),
      afterData: toUserAuditData(updated),
    });
  });

  return { id: id.toString(), isActive: parsed.data.isActive };
}

export async function changeUserRoleForAdmin(
  session: AdminAreaSession,
  id: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const parsed = userRoleChangeSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }

  const existing = await adminUsers.findUserRole(id);
  if (!existing) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  if (existing.role === "super_admin") {
    throw new ForbiddenError(messages.adminUsers.superAdminReadOnly);
  }
  if (existing.role === parsed.data.role) {
    return { id: id.toString(), role: existing.role };
  }

  await getPrisma().$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id },
      data: { role: parsed.data.role },
    });
    // Demoting a manager removes department assignments (DB trigger also guards).
    if (parsed.data.role !== "content_manager") {
      await tx.managerDepartment.deleteMany({ where: { userId: id } });
    }
    await writeAudit(tx, {
      actorId: session.userId,
      action: "user.role_change",
      entityType: "user",
      entityId: id.toString(),
      beforeData: toUserAuditData(existing),
      afterData: toUserAuditData(updated),
    });
  });

  return { id: id.toString(), role: parsed.data.role };
}

export async function revokeUserSessionsForAdmin(session: AdminAreaSession, id: bigint) {
  requireSuperAdmin(session);
  const existing = await adminUsers.findUserRole(id);
  if (!existing) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  if (existing.role === "super_admin") {
    throw new ForbiddenError(messages.adminUsers.superAdminReadOnly);
  }

  const now = new Date();
  await getPrisma().$transaction(async (tx) => {
    await tx.session.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: now },
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "user.revoke_sessions",
      entityType: "user",
      entityId: id.toString(),
      beforeData: toUserAuditData(existing),
      afterData: toUserAuditData(existing),
    });
  });

  return { id: id.toString(), revoked: true };
}

// Re-exported for route handlers that need the session repository directly.
export { sessions };
