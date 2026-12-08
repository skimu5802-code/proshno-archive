// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { generateToken, hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import { AppError, ConflictError } from "@/server/errors/app-error";
import * as authTokens from "@/server/repositories/auth-token-repository";
import * as sessions from "@/server/repositories/session-repository";
import * as auth from "@/server/services/auth-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function expectAppCode(promise: Promise<unknown>, code: string): Promise<AppError> {
  try {
    await promise;
    throw new Error("expected AppError");
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    const appError = error as AppError;
    expect(appError.code).toBe(code);
    return appError;
  }
}

const signupInput = { name: "Test Student", email: "student@test.local", password: "password123" };

describe.skipIf(!isTestDatabase)("auth flows", () => {
  const db = () => getPrisma();

  beforeEach(async () => {
    await db().$executeRaw(Prisma.sql`TRUNCATE TABLE users, sessions, auth_tokens CASCADE`);
  });

  it("signup stores only hashed password and token, and blocks duplicate email", async () => {
    const result = await auth.signup(signupInput);
    const user = await db().user.findUniqueOrThrow({ where: { id: result.userId } });
    expect(user.passwordHash).not.toBe(signupInput.password);
    expect(user.emailVerifiedAt).toBeNull();
    expect(user.role).toBe("student");

    const stored = await db().authToken.findUniqueOrThrow({
      where: { tokenHash: hashToken(result.token) },
    });
    expect(stored.tokenHash).not.toBe(result.token);
    expect(stored.type).toBe("email_verify");
    expect(stored.usedAt).toBeNull();

    await expect(
      auth.signup({ ...signupInput, email: "STUDENT@test.local" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("verifies a token once, then rejects reuse and expiry", async () => {
    const result = await auth.signup(signupInput);
    await auth.verifyEmail(result.token);
    const user = await db().user.findUniqueOrThrow({ where: { id: result.userId } });
    expect(user.emailVerifiedAt).not.toBeNull();

    const reused = await expectAppCode(auth.verifyEmail(result.token), "VALIDATION");
    expect(reused.message).toBe(messages.errors.usedToken);

    const expiredToken = generateToken();
    await authTokens.createAuthToken({
      userId: result.userId,
      type: "email_verify",
      tokenHash: hashToken(expiredToken),
      expiresAt: new Date(Date.now() - 1000),
    });
    const expired = await expectAppCode(auth.verifyEmail(expiredToken), "VALIDATION");
    expect(expired.message).toBe(messages.errors.expiredToken);
  });

  it("rejects unknown email and wrong password with the same message, and requires verification", async () => {
    const result = await auth.signup(signupInput);
    const unknown = await expectAppCode(
      auth.login({ email: "nobody@test.local", password: "password123" }),
      "UNAUTHORIZED",
    );
    const unverified = await expectAppCode(auth.login(signupInput), "FORBIDDEN");
    expect(unverified.message).toBe(messages.errors.unverified);

    await auth.verifyEmail(result.token);
    const wrong = await expectAppCode(
      auth.login({ email: signupInput.email, password: "wrong-password" }),
      "UNAUTHORIZED",
    );
    expect(wrong.message).toBe(unknown.message);
    expect(unknown.message).toBe(messages.errors.invalidCredentials);
  });

  it("logs in with a hashed session, reads it, then logs out", async () => {
    const result = await auth.signup(signupInput);
    await auth.verifyEmail(result.token);
    const login = await auth.login(signupInput);
    expect(login.user.email).toBe(signupInput.email);
    expect("passwordHash" in login.user).toBe(false);

    const stored = await db().session.findUniqueOrThrow({ where: { id: hashToken(login.token) } });
    expect(stored.id).not.toBe(login.token);
    expect(await auth.getSessionUser(login.token)).not.toBeNull();

    await auth.logout(login.token);
    expect(await auth.getSessionUser(login.token)).toBeNull();
  });

  it("does not read a revoked session", async () => {
    const result = await auth.signup(signupInput);
    await auth.verifyEmail(result.token);
    const login = await auth.login(signupInput);
    await sessions.revokeSession(hashToken(login.token), new Date());
    expect(await auth.getSessionUser(login.token)).toBeNull();
    expect(await auth.getSessionUser(undefined)).toBeNull();
  });
});
