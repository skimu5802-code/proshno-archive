import { getPrisma } from "@/server/db/client";

/** Finds a linked social account together with a non-deleted user. */
export function findOAuthAccount(provider: string, providerAccountId: string) {
  return getPrisma().oAuthAccount.findFirst({
    where: { provider, providerAccountId, users: { deletedAt: null } },
    include: { users: true },
  });
}

/** Links a verified social identity to an existing user. */
export function linkOAuthAccount(data: {
  userId: bigint;
  provider: string;
  providerAccountId: string;
  verifiedAt: Date;
  wasEmailVerified: boolean;
}) {
  const prisma = getPrisma();
  const link = prisma.oAuthAccount.create({
    data: {
      userId: data.userId,
      provider: data.provider,
      providerAccountId: data.providerAccountId,
    },
  });

  if (data.wasEmailVerified) {
    return prisma.$transaction([
      link,
      prisma.user.updateMany({
        where: { id: data.userId, emailVerifiedAt: null },
        data: { emailVerifiedAt: data.verifiedAt },
      }),
    ]);
  }

  // An unverified password account is taken over by the verified Google identity:
  // drop the old password and revoke every session in the same transaction.
  return prisma.$transaction([
    link,
    prisma.user.update({
      where: { id: data.userId },
      data: { emailVerifiedAt: data.verifiedAt, passwordHash: null },
    }),
    prisma.session.updateMany({
      where: { userId: data.userId, revokedAt: null },
      data: { revokedAt: data.verifiedAt },
    }),
  ]);
}
