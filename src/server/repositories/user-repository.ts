import { Prisma } from "@/generated/prisma/client";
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

/** Creates a verified student and its Google identity in one transaction. */
export function createGoogleUser(data: {
  publicId: string;
  name: string;
  email: string;
  verifiedAt: Date;
  googleSub: string;
}) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        publicId: data.publicId,
        name: data.name,
        email: data.email,
        emailVerifiedAt: data.verifiedAt,
        passwordHash: null,
        role: "student",
      },
    });
    await tx.oAuthAccount.create({
      data: { userId: user.id, provider: "google", providerAccountId: data.googleSub },
    });
    return user;
  });
}

export function findActiveSuperAdmin() {
  return getPrisma().user.findFirst({ where: { role: "super_admin", deletedAt: null } });
}

/** Returns null when the single-super-admin index rejects the insert. */
export function createSuperAdminUser(data: {
  publicId: string;
  name: string;
  email: string;
  passwordHash: string;
  verifiedAt: Date;
}) {
  return getPrisma()
    .user.create({
      data: {
        publicId: data.publicId,
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: "super_admin",
        emailVerifiedAt: data.verifiedAt,
      },
    })
    .catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return null;
      }
      throw error;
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

/** Consumes a reset token, sets the new password, and revokes every session in one transaction. */
export function completePasswordReset(
  tokenId: bigint,
  userId: bigint,
  passwordHash: string,
  at: Date,
) {
  const prisma = getPrisma();
  return prisma.$transaction([
    prisma.authToken.updateMany({ where: { id: tokenId, usedAt: null }, data: { usedAt: at } }),
    prisma.authToken.updateMany({
      where: { userId, type: "password_reset", usedAt: null },
      data: { usedAt: at },
    }),
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: at } }),
  ]);
}

export function updateUserProfile(
  userId: bigint,
  data: {
    name: string;
    phone?: string | null;
    departmentId?: bigint | null;
    academicYear?: number | null;
    collegeName?: string | null;
  },
) {
  return getPrisma().user.update({ where: { id: userId }, data });
}

export function updateUserPassword(userId: bigint, passwordHash: string) {
  return getPrisma().user.update({ where: { id: userId }, data: { passwordHash } });
}

/** Consumes a one-time token and verifies the email in a single transaction. */
export function completeEmailVerification(tokenId: bigint, userId: bigint, at: Date) {
  const prisma = getPrisma();
  return prisma.$transaction([
    prisma.authToken.updateMany({ where: { id: tokenId, usedAt: null }, data: { usedAt: at } }),
    prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: at } }),
  ]);
}
