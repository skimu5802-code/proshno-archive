import { getPrisma } from "@/server/db/client";

export function findTwoFactor(userId: bigint) {
  return getPrisma().twoFactor.findUnique({ where: { userId } });
}

/** Replaces any pending/enrolled setup; recovery codes are stored as hashes only. */
export function saveTwoFactorSetup(data: {
  userId: bigint;
  secretEncrypted: string;
  recoveryCodeHashes: string[];
}) {
  const now = new Date();
  return getPrisma().twoFactor.upsert({
    where: { userId: data.userId },
    create: {
      userId: data.userId,
      secretEncrypted: data.secretEncrypted,
      recoveryCodeHashes: data.recoveryCodeHashes,
      createdAt: now,
      updatedAt: now,
    },
    update: {
      secretEncrypted: data.secretEncrypted,
      recoveryCodeHashes: data.recoveryCodeHashes,
      enabledAt: null,
      updatedAt: now,
    },
  });
}

/** Enrolls 2FA and completes the current session in one transaction. */
export function enableTwoFactorForSession(data: {
  userId: bigint;
  sessionId: string;
  at: Date;
}): Promise<boolean> {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const record = await tx.twoFactor.findUnique({ where: { userId: data.userId } });
    if (!record) {
      return false;
    }
    await tx.twoFactor.update({
      where: { userId: data.userId },
      data: { enabledAt: data.at, updatedAt: data.at },
    });
    await tx.session.updateMany({
      where: { id: data.sessionId, revokedAt: null, twoFactorAt: null },
      data: { twoFactorAt: data.at, lastSeenAt: data.at },
    });
    return true;
  });
}

/** Consumes a recovery code and completes the session atomically, so a code is used once. */
export function completeWithRecoveryCode(data: {
  userId: bigint;
  sessionId: string;
  codeHash: string;
  at: Date;
}): Promise<boolean> {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const record = await tx.twoFactor.findUnique({ where: { userId: data.userId } });
    if (
      !record ||
      record.enabledAt === null ||
      !record.recoveryCodeHashes.includes(data.codeHash)
    ) {
      return false;
    }
    await tx.twoFactor.update({
      where: { userId: data.userId },
      data: {
        recoveryCodeHashes: record.recoveryCodeHashes.filter((hash) => hash !== data.codeHash),
        updatedAt: data.at,
      },
    });
    await tx.session.updateMany({
      where: { id: data.sessionId, revokedAt: null, twoFactorAt: null },
      data: { twoFactorAt: data.at, lastSeenAt: data.at },
    });
    return true;
  });
}
