// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { hash } from "@node-rs/argon2";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { NotFoundError, UnauthorizedError } from "@/server/errors/app-error";
import {
  getAccountProfile,
  listAccountSessions,
  revokeAccountSession,
  updateAccountProfile,
} from "@/server/services/account-service";
import { canAccessRoute } from "@/server/policies/route-access-policy";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

const TRUNCATE = `
  TRUNCATE TABLE download_tokens, downloads, audit_logs, sessions, users CASCADE`;

async function seedUserWithSession(emailPrefix: string) {
  const prisma = getPrisma();
  const passwordHash = await hash("password123");
  const user = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Owner",
      email: `${emailPrefix}-${generatePublicId()}@test.local`,
      passwordHash,
      role: "student",
      emailVerifiedAt: new Date(),
    },
  });
  const rawToken = generateToken();
  const session = await prisma.session.create({
    data: {
      id: hashToken(rawToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  return { user, rawToken, session };
}

describe.skipIf(!isTestDatabase)("B5 account permissions (server-side)", () => {
  beforeEach(async () => {
    await getPrisma().$executeRawUnsafe(TRUNCATE);
  });

  it("guest (no token / bad token) is refused by every account service", async () => {
    await seedUserWithSession("owner");
    await expect(getAccountProfile(undefined)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(getAccountProfile("not-a-real-token")).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(listAccountSessions(undefined)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(updateAccountProfile(undefined, { name: "X" })).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(revokeAccountSession(undefined, "any-session")).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it("user can only see and mutate their own profile", async () => {
    const owner = await seedUserWithSession("owner");
    const other = await seedUserWithSession("other");

    const profile = await getAccountProfile(owner.rawToken);
    expect(profile.email).toBe(owner.user.email);

    const updated = await updateAccountProfile(owner.rawToken, { name: "Renamed" });
    expect(updated.name).toBe("Renamed");

    const otherStored = await getPrisma().user.findUniqueOrThrow({ where: { id: other.user.id } });
    expect(otherStored.name).toBe("Owner");
  });

  it("user cannot revoke another user's session", async () => {
    const owner = await seedUserWithSession("owner");
    const victim = await seedUserWithSession("victim");

    await expect(revokeAccountSession(owner.rawToken, victim.session.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );

    const victimSession = await getPrisma().session.findUnique({
      where: { id: victim.session.id },
    });
    expect(victimSession?.revokedAt).toBeNull();

    // Own session revoke still works.
    await revokeAccountSession(owner.rawToken, owner.session.id);
    const revoked = await getPrisma().session.findUnique({ where: { id: owner.session.id } });
    expect(revoked?.revokedAt).not.toBeNull();
  });

  it("account API routes require authentication in the route policy", () => {
    expect(canAccessRoute("guest", "GET", "/api/v1/account/profile")).toBe(false);
    expect(canAccessRoute("guest", "GET", "/api/v1/account/sessions")).toBe(false);
    expect(canAccessRoute("guest", "DELETE", "/api/v1/account/sessions/[id]")).toBe(false);
    expect(canAccessRoute("student", "GET", "/api/v1/account/profile")).toBe(true);
    expect(canAccessRoute("student", "DELETE", "/api/v1/account/sessions/[id]")).toBe(true);
  });
});
