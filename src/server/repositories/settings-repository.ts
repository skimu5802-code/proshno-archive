import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

export function listSettings() {
  return getPrisma().siteSetting.findMany({
    orderBy: { key: "asc" },
    select: { key: true, value: true, updatedAt: true, updatedBy: true },
  });
}

export function upsertSetting(
  tx: Prisma.TransactionClient,
  key: string,
  value: Prisma.InputJsonValue,
  updatedBy: bigint,
) {
  return tx.siteSetting.upsert({
    where: { key },
    create: { key, value, updatedBy },
    update: { value, updatedBy },
  });
}
