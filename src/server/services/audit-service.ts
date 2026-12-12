import { messages } from "@/lib/messages";
import { ForbiddenError, ValidationError } from "@/server/errors/app-error";
import * as adminUsers from "@/server/repositories/admin-user-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { auditListQuerySchema, type AuditListQuery } from "@/server/validators/admin-users";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseAuditQuery(input: unknown): AuditListQuery {
  const parsed = auditListQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function parseDate(value: string | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function ipPrefix(ipHash: string | null): string | null {
  if (!ipHash) {
    return null;
  }
  return ipHash.slice(0, 8);
}

export async function listAuditLogsForAdmin(session: AdminAreaSession, input: unknown) {
  requireSuperAdmin(session);
  const query = parseAuditQuery(input);
  const from = parseDate(query.from);
  const to = parseDate(query.to);
  // `to` is inclusive end-of-day when a date-only value is supplied.
  const toInclusive =
    to && query.to && /^\d{4}-\d{2}-\d{2}$/.test(query.to)
      ? new Date(to.getTime() + 24 * 60 * 60 * 1000 - 1)
      : to;

  const [rows, total] = await adminUsers.listAuditLogs({
    actorId: query.actorId ? BigInt(query.actorId) : undefined,
    action: query.action,
    entityType: query.entityType,
    from,
    to: toInclusive,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    rows: rows.map((row) => ({
      id: row.id.toString(),
      actorId: row.actorId?.toString() ?? null,
      actor: row.users
        ? { id: row.users.id.toString(), name: row.users.name, role: row.users.role }
        : null,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      beforeData: row.beforeData ?? null,
      afterData: row.afterData ?? null,
      ipPrefix: ipPrefix(row.ipHash),
      createdAt: row.createdAt.toISOString(),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function listAuditFiltersForAdmin(session: AdminAreaSession) {
  requireSuperAdmin(session);
  const [actors, actions, entityTypes] = await Promise.all([
    adminUsers.listAuditActors(),
    adminUsers.listAuditActions(),
    adminUsers.listAuditEntityTypes(),
  ]);
  return {
    actors: actors.map((row) => ({
      id: row.id.toString(),
      name: row.name,
      role: row.role,
    })),
    actions: actions.map((row) => row.action),
    entityTypes: entityTypes.map((row) => row.entityType),
  };
}
