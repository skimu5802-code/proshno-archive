// @vitest-environment node
import { hash } from "@node-rs/argon2";
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import * as sessions from "@/server/repositories/session-repository";
import { getSessionUser, loginWithGoogle } from "@/server/services/auth-service";
import { clearRateLimits } from "@/server/services/rate-limit-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function createAccount(options: { verified: boolean; sessionCount: number }) {
  const passwordHash = await hash("password123");
  const user = await getPrisma().user.create({
    data: {
      publicId: generatePublicId(),
      name: "Link Test",
      email: `link-${generatePublicId()}@test.local`,
      passwordHash,
      emailVerifiedAt: options.verified ? new Date() : null,
    },
  });
  const sessionTokens: string[] = [];
  for (let i = 0; i < options.sessionCount; i++) {
    const token = generateToken();
    await sessions.createSession({
      id: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
    sessionTokens.push(token);
  }
  return { user, sessionTokens };
}

describe.skipIf(!isTestDatabase)("Google account linking", () => {
  beforeEach(async () => {
    await getPrisma()
      .$executeRaw`TRUNCATE TABLE users, sessions, auth_tokens, oauth_accounts CASCADE`;
    clearRateLimits();
  });

  it("drops the password and revokes every session when linking to an unverified email", async () => {
    const { user, sessionTokens } = await createAccount({ verified: false, sessionCount: 2 });

    const result = await loginWithGoogle({
      email: user.email,
      name: user.name,
      googleSub: "google-unverified-1",
    });

    const updated = await getPrisma().user.findUniqueOrThrow({ where: { id: user.id } });
    expect(updated.passwordHash).toBeNull();
    expect(updated.emailVerifiedAt).not.toBeNull();

    for (const token of sessionTokens) {
      const old = await getPrisma().session.findUniqueOrThrow({
        where: { id: hashToken(token) },
      });
      expect(old.revokedAt).not.toBeNull();
    }
    expect(result.user.role).toBe("student");
    expect(await getSessionUser(result.token)).not.toBeNull();

    const oauth = await getPrisma().oAuthAccount.findUniqueOrThrow({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: "google-unverified-1",
        },
      },
    });
    expect(oauth.userId).toBe(user.id);
  });

  it("keeps the password and existing sessions when linking to a verified email", async () => {
    const { user, sessionTokens } = await createAccount({ verified: true, sessionCount: 2 });

    await loginWithGoogle({ email: user.email, name: user.name, googleSub: "google-verified-1" });

    const updated = await getPrisma().user.findUniqueOrThrow({ where: { id: user.id } });
    expect(updated.passwordHash).not.toBeNull();
    for (const token of sessionTokens) {
      const old = await getPrisma().session.findUniqueOrThrow({
        where: { id: hashToken(token) },
      });
      expect(old.revokedAt).toBeNull();
    }
  });
});
