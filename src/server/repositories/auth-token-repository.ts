import type { AuthTokenType } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

interface AuthTokenInput {
  userId: bigint;
  type: AuthTokenType;
  tokenHash: string;
  expiresAt: Date;
}

export function createAuthToken(data: AuthTokenInput) {
  return getPrisma().authToken.create({ data });
}

export function findAuthTokenByHash(tokenHash: string) {
  return getPrisma().authToken.findUnique({ where: { tokenHash } });
}

export function markAuthTokenUsed(id: bigint, at: Date) {
  return getPrisma().authToken.updateMany({ where: { id, usedAt: null }, data: { usedAt: at } });
}

export function revokeUnusedTokens(userId: bigint, type: AuthTokenType, at: Date) {
  return getPrisma().authToken.updateMany({
    where: { userId, type, usedAt: null },
    data: { usedAt: at },
  });
}
