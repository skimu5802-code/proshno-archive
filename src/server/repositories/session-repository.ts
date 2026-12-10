import { getPrisma } from "@/server/db/client";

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

export function findActiveSession(id: string) {
  return getPrisma().session.findFirst({
    where: { id, revokedAt: null, expiresAt: { gt: new Date() }, users: { deletedAt: null } },
    include: { users: true },
  });
}

export function revokeSession(id: string, at: Date) {
  return getPrisma().session.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: at } });
}

export function deleteExpiredSessions(now: Date) {
  return getPrisma().session.deleteMany({ where: { expiresAt: { lt: now } } });
}
