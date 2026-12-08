import { getPrisma } from "@/server/db/client";

export function findUserByEmail(email: string) {
  return getPrisma().user.findFirst({ where: { email, deletedAt: null } });
}

export function findUserByPublicId(publicId: string) {
  return getPrisma().user.findFirst({ where: { publicId } });
}

export function createUser(data: {
  publicId: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
}) {
  return getPrisma().user.create({
    data: {
      publicId: data.publicId,
      name: data.name,
      email: data.email,
      phone: data.phone ?? null,
      passwordHash: data.passwordHash,
      role: "student",
    },
  });
}

export function markEmailVerified(userId: bigint, at: Date) {
  return getPrisma().user.update({
    where: { id: userId },
    data: { emailVerifiedAt: at },
  });
}

export function updateLastLogin(userId: bigint, at: Date) {
  return getPrisma().user.update({ where: { id: userId }, data: { lastLoginAt: at } });
}

/** Consumes a one-time token and verifies the email in a single transaction. */
export function completeEmailVerification(tokenId: bigint, userId: bigint, at: Date) {
  const prisma = getPrisma();
  return prisma.$transaction([
    prisma.authToken.updateMany({ where: { id: tokenId, usedAt: null }, data: { usedAt: at } }),
    prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: at } }),
  ]);
}
