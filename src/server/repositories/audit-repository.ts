import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

export interface AuditWrite {
  actorId: bigint;
  action: string;
  entityType: string;
  entityId: string;
  beforeData?: Prisma.InputJsonValue | null;
  afterData?: Prisma.InputJsonValue | null;
}

/** Append-only audit row. Call inside the mutation transaction when one exists. */
export function writeAudit(tx: Prisma.TransactionClient, data: AuditWrite) {
  return tx.auditLog.create({
    data: {
      actorId: data.actorId,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId,
      beforeData: data.beforeData ?? undefined,
      afterData: data.afterData ?? undefined,
    },
  });
}

/** Standalone audit write (no surrounding transaction). */
export function writeAuditLog(data: AuditWrite) {
  return writeAudit(getPrisma(), data);
}
