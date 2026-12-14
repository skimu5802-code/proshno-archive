import { hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { writeAuditLog } from "@/server/repositories/audit-repository";
import * as takedowns from "@/server/repositories/takedown-repository";
import type { TakedownResolution, TakedownStatusFilter } from "@/server/repositories/takedown-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { enforceRateLimit } from "@/server/services/rate-limit-service";
import { takedownCreateSchema } from "@/server/validators/takedown";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseCreate(input: unknown) {
  const parsed = takedownCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function clampPage(value: number | undefined): number {
  return Number.isFinite(value) && (value ?? 0) > 0 ? Math.floor(value as number) : 1;
}

function clampPageSize(value: number | undefined): number {
  const pageSize = Number.isFinite(value) && (value ?? 0) > 0 ? Math.floor(value as number) : 20;
  return Math.min(Math.max(pageSize, 1), 100);
}

function parseStatus(value: string | null | undefined): TakedownStatusFilter | undefined {
  return value === "open" || value === "resolved" || value === "rejected" ? value : undefined;
}

/** Public, rate-limited takedown/report submission. Guests allowed. */
export async function createTakedownRequest(input: unknown, ip?: string): Promise<{ id: string }> {
  const data = parseCreate(input);

  const emailKey = data.email.toLowerCase();
  enforceRateLimit("contact", emailKey);
  if (ip) {
    enforceRateLimit("contact", `ip:${hashToken(ip)}`);
  }

  let questionId: bigint | null = null;
  if (data.questionLink) {
    const slug = takedowns.extractQuestionSlug(data.questionLink);
    const question = slug ? await takedowns.findQuestionIdBySlug(slug) : null;
    if (!question) {
      throw new ValidationError(messages.takedown.questionNotFound);
    }
    questionId = question;
  }

  const row = await takedowns.createTakedownRequest({
    questionId,
    reporterName: data.name,
    reporterEmail: data.email,
    reason: data.reason,
  });

  return { id: row.id.toString() };
}

/** Super-admin list of takedown requests. Reporter email is admin-only. */
export async function listTakedownRequestsForAdmin(
  session: AdminAreaSession,
  input: { status?: string | null; page?: number; pageSize?: number },
) {
  requireSuperAdmin(session);

  const page = clampPage(input.page);
  const pageSize = clampPageSize(input.pageSize);
  const status = parseStatus(input.status);

  const result = await takedowns.listTakedownRequests({ status, page, pageSize });

  return {
    rows: result.rows.map((row) => ({
      id: row.id.toString(),
      status: row.status,
      reason: row.reason,
      reporterName: row.reporterName,
      reporterEmail: row.reporterEmail,
      createdAt: row.createdAt.toISOString(),
      resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
      questionId: row.questionId ? row.questionId.toString() : null,
      questionSlug: row.questions?.slug ?? null,
      resolvedByName: row.users?.name ?? null,
    })),
    total: result.total,
    page,
    pageSize,
  };
}

/**
 * Ticket-only moderation: resolve/reject records the decision and audit.
 * It does NOT change question publish/unpublish state (separate admin action).
 */
export async function resolveTakedownRequest(
  session: AdminAreaSession,
  idRaw: string,
  action: TakedownResolution,
): Promise<{ id: string; status: TakedownResolution }> {
  requireSuperAdmin(session);

  if (!/^\d+$/.test(idRaw)) {
    throw new NotFoundError(messages.adminTakedowns.notFound);
  }
  const id = BigInt(idRaw);

  const existing = await takedowns.findTakedownById(id);
  if (!existing) {
    throw new NotFoundError(messages.adminTakedowns.notFound);
  }
  if (existing.status !== "open") {
    throw new ConflictError(messages.adminTakedowns.alreadyHandled);
  }

  await takedowns.updateTakedownStatus({ id, status: action, resolvedBy: session.userId });

  await writeAuditLog({
    actorId: session.userId,
    action: action === "resolved" ? "takedown.resolve" : "takedown.reject",
    entityType: "takedown_request",
    entityId: id.toString(),
    beforeData: { status: existing.status },
    afterData: { status: action, resolved_by: session.userId.toString() },
  });

  return { id: id.toString(), status: action };
}
