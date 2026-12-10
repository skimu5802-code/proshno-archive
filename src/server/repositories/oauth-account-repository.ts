import { getPrisma } from "@/server/db/client";

/** Finds a linked social account together with a non-deleted user. */
export function findOAuthAccount(provider: string, providerAccountId: string) {
  return getPrisma().oAuthAccount.findFirst({
    where: { provider, providerAccountId, users: { deletedAt: null } },
    include: { users: true },
  });
}

/** Links a verified social identity to an existing user; verifies the email only if pending. */
export function linkOAuthAccount(data: {
  userId: bigint;
  provider: string;
  providerAccountId: string;
  verifiedAt: Date;
}) {
  const prisma = getPrisma();
  return prisma.$transaction([
    prisma.oAuthAccount.create({
      data: {
        userId: data.userId,
        provider: data.provider,
        providerAccountId: data.providerAccountId,
      },
    }),
    prisma.user.updateMany({
      where: { id: data.userId, emailVerifiedAt: null },
      data: { emailVerifiedAt: data.verifiedAt },
    }),
  ]);
}
