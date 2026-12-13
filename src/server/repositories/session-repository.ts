import { getPrisma } from "@/server/db/client";
import { io } from "next/cache";

interface SessionInput {
  id: string;
  userId: bigint;
  expiresAt: Date;
  ipHash?: string;
  userAgent?: string;
}

export function createSession(data: SessionInput) {
  return getPrisma().session.create({ data });
}

export async function findActiveSession(id: string) {
  await io();
  return getPrisma().session.findFirst({
    where: { id, revokedAt: null, expiresAt: { gt: new Date() }, users: { deletedAt: null } },
    include: { users: true },
  });
}

/** Session plus user and 2FA record, for admin authorization. */
export async function findActiveSessionForAdmin(id: string) {
  await io();
  return getPrisma().session.findFirst({
    where: { id, revokedAt: null, expiresAt: { gt: new Date() }, users: { deletedAt: null } },
    include: { users: { include: { twoFactor: true } } },
  });
}

export function markSessionTwoFactorComplete(id: string, at: Date) {
  return getPrisma().session.updateMany({
    where: { id, revokedAt: null, twoFactorAt: null },
    data: { twoFactorAt: at, lastSeenAt: at },
  });
}

export function revokeSession(id: string, at: Date) {
  return getPrisma().session.updateMany({
    where: { id, revokedAt: null },
    data: { revokedAt: at },
  });
}

export function listActiveSessions(userId: bigint, now: Date) {
  return getPrisma().session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: now } },
    orderBy: { lastSeenAt: "desc" },
    select: { id: true, createdAt: true, lastSeenAt: true, expiresAt: true, userAgent: true },
  });
}

export function revokeUserSession(userId: bigint, sessionId: string, at: Date) {
  return getPrisma().session.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { revokedAt: at },
  });
}

export function revokeAllUserSessions(userId: bigint, at: Date) {
  return getPrisma().session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: at },
  });
}

export function deleteExpiredSessions(now: Date) {
  return getPrisma().session.deleteMany({ where: { expiresAt: { lt: now } } });
}
