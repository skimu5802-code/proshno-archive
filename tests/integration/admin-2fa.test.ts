// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { generateTotpCode } from "@/lib/totp";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  RateLimitError,
  ValidationError,
} from "@/server/errors/app-error";
import * as sessions from "@/server/repositories/session-repository";
import { resetEnvCache } from "@/server/env";
import { createSuperAdmin } from "@/server/services/admin-service";
import { login, requireAdminSession } from "@/server/services/auth-service";
import { clearRateLimits } from "@/server/services/rate-limit-service";
import {
  confirmTwoFactor,
  setupTwoFactor,
  verifyTwoFactor,
} from "@/server/services/two-factor-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function createAdminWithPendingSession(email = "admin@test.local"): Promise<string> {
  await createSuperAdmin({ name: "Owner", email, password: "password123" });
  const result = await login({ email, password: "password123" });
  expect(result.requiresTwoFactor).toBe(true);
  return result.token;
}

async function adminId(): Promise<bigint> {
  return (await getPrisma().user.findFirstOrThrow({ where: { role: "super_admin" } })).id;
}

async function freshPendingSession(userId: bigint): Promise<string> {
  const token = generateToken();
  await sessions.createSession({
    id: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  return token;
}

describe.skipIf(!isTestDatabase)("P1-7 super admin and 2FA", () => {
  beforeEach(async () => {
    // These tests exercise the enforced-2FA path.
    process.env.ADMIN_2FA_REQUIRED = "true";
    resetEnvCache();
    await getPrisma()
      .$executeRaw`TRUNCATE TABLE users, sessions, auth_tokens, oauth_accounts, two_factor CASCADE`;
    clearRateLimits();
  });

  afterEach(() => {
    delete process.env.ADMIN_2FA_REQUIRED;
    resetEnvCache();
  });

  it("refuses a second super admin and the database index backstops it", async () => {
    await createSuperAdmin({ name: "Owner", email: "admin@test.local", password: "password123" });

    await expect(
      createSuperAdmin({ name: "Other", email: "other@test.local", password: "password123" }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(await getPrisma().user.count({ where: { role: "super_admin", deletedAt: null } })).toBe(
      1,
    );

    await expect(
      getPrisma().user.create({
        data: {
          publicId: generatePublicId(),
          name: "Third",
          email: "third@test.local",
          role: "super_admin",
          emailVerifiedAt: new Date(),
        },
      }),
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  });

  it("shows 10 recovery codes once, storing the secret encrypted and the codes hashed", async () => {
    const token = await createAdminWithPendingSession();
    const setup = await setupTwoFactor(token);

    expect(setup.secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(setup.qrDataUrl).toContain("data:image/png;base64,");
    expect(setup.recoveryCodes).toHaveLength(10);

    const record = await getPrisma().twoFactor.findFirstOrThrow();
    expect(record.secretEncrypted).not.toContain(setup.secret);
    expect(record.recoveryCodeHashes).toHaveLength(10);
    for (const code of setup.recoveryCodes) {
      expect(record.recoveryCodeHashes).toContain(hashToken(code.replace(/-/g, "")));
    }
    expect(record.enabledAt).toBeNull();
  });

  it("rejects a wrong code and rate-limits the TOTP step", async () => {
    const token = await createAdminWithPendingSession();
    const setup = await setupTwoFactor(token);

    for (let i = 0; i < 5; i++) {
      await expect(confirmTwoFactor(token, "000000")).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(confirmTwoFactor(token, "000000")).rejects.toBeInstanceOf(RateLimitError);
    await expect(
      confirmTwoFactor(token, generateTotpCode(setup.secret, Date.now())),
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it("completes admin access only after a correct confirmation code", async () => {
    const token = await createAdminWithPendingSession();
    await expect(requireAdminSession(token)).rejects.toBeInstanceOf(ForbiddenError);

    const setup = await setupTwoFactor(token);
    await confirmTwoFactor(token, generateTotpCode(setup.secret, Date.now()));

    const admin = await requireAdminSession(token);
    expect(admin.user.role).toBe("super_admin");
    expect(admin.user.email).toBe("admin@test.local");
    expect((await getPrisma().twoFactor.findFirstOrThrow()).enabledAt).not.toBeNull();
  });

  it("makes each recovery code single use", async () => {
    const token = await createAdminWithPendingSession();
    const setup = await setupTwoFactor(token);
    await confirmTwoFactor(token, generateTotpCode(setup.secret, Date.now()));
    const code = setup.recoveryCodes[0];
    if (!code) {
      throw new Error("setup must return recovery codes");
    }
    const userId = await adminId();

    const first = await freshPendingSession(userId);
    await verifyTwoFactor(first, code);
    expect((await requireAdminSession(first)).user.role).toBe("super_admin");

    const second = await freshPendingSession(userId);
    await expect(verifyTwoFactor(second, code)).rejects.toBeInstanceOf(ValidationError);
    await expect(requireAdminSession(second)).rejects.toBeInstanceOf(ForbiddenError);
    expect((await getPrisma().twoFactor.findFirstOrThrow()).recoveryCodeHashes).toHaveLength(9);
  });

  it("blocks a non-super-admin session from admin access", async () => {
    const user = await getPrisma().user.create({
      data: {
        publicId: generatePublicId(),
        name: "Student",
        email: "student@test.local",
        role: "student",
        emailVerifiedAt: new Date(),
      },
    });
    const token = await freshPendingSession(user.id);
    await expect(requireAdminSession(token)).rejects.toBeInstanceOf(ForbiddenError);
  });
});
