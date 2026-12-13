// @vitest-environment node
import { verify } from "@node-rs/argon2";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import { AppError } from "@/server/errors/app-error";
import { clearRateLimits } from "@/server/services/rate-limit-service";
import * as auth from "@/server/services/auth-service";

vi.mock("@node-rs/argon2", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@node-rs/argon2")>();
  return { ...actual, verify: vi.fn(actual.verify) };
});

const verifyMock = vi.mocked(verify);
const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;
const signupInput = { name: "Test Student", email: "security@test.local", password: "password123" };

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

async function createVerifiedUser(): Promise<bigint> {
  const result = await auth.signup(signupInput);
  await auth.verifyEmail(result.token);
  return result.userId;
}

describe.skipIf(!isTestDatabase)("login security", () => {
  beforeEach(async () => {
    await getPrisma()
      .$executeRaw`TRUNCATE TABLE users, sessions, auth_tokens, oauth_accounts CASCADE`;
    clearRateLimits();
    verifyMock.mockClear();
  });

  it("checks a dummy password hash for an unknown email and returns the same error as a wrong password", async () => {
    const unknown = await expectAppCode(
      auth.login({ email: "nobody@test.local", password: "password123" }),
      "UNAUTHORIZED",
    );
    expect(verifyMock).toHaveBeenCalledTimes(1);

    const userId = await createVerifiedUser();
    expect(userId).toBeTypeOf("bigint");
    const wrong = await expectAppCode(
      auth.login({ email: signupInput.email, password: "wrong-password" }),
      "UNAUTHORIZED",
    );

    expect(wrong.message).toBe(unknown.message);
    expect(unknown.message).toBe(messages.errors.invalidCredentials);
  });

  it("returns the inactive error only after the password matches", async () => {
    const userId = await createVerifiedUser();
    await getPrisma().user.update({ where: { id: userId }, data: { isActive: false } });

    const wrong = await expectAppCode(
      auth.login({ email: signupInput.email, password: "wrong-password" }),
      "UNAUTHORIZED",
    );
    expect(wrong.message).toBe(messages.errors.invalidCredentials);

    const correct = await expectAppCode(auth.login(signupInput), "FORBIDDEN");
    expect(correct.message).toBe(messages.errors.inactive);
  });

  it("returns the unverified error only after the password matches", async () => {
    await auth.signup(signupInput);

    const wrong = await expectAppCode(
      auth.login({ email: signupInput.email, password: "wrong-password" }),
      "UNAUTHORIZED",
    );
    expect(wrong.message).toBe(messages.errors.invalidCredentials);

    const correct = await expectAppCode(auth.login(signupInput), "FORBIDDEN");
    expect(correct.message).toBe(messages.errors.unverified);
  });

  it("gives a passwordless (Google-only) account the generic error and still runs a dummy hash", async () => {
    await getPrisma().user.create({
      data: {
        publicId: generatePublicId(),
        name: "Google Only",
        email: "google-only@test.local",
        passwordHash: null,
        emailVerifiedAt: new Date(),
      },
    });

    const error = await expectAppCode(
      auth.login({ email: "google-only@test.local", password: "password123" }),
      "UNAUTHORIZED",
    );
    expect(error.message).toBe(messages.errors.invalidCredentials);
    expect(verifyMock).toHaveBeenCalledTimes(1);
  });

  it("logs in normally with a matching password", async () => {
    await createVerifiedUser();
    verifyMock.mockClear();
    const result = await auth.login(signupInput);
    expect(verifyMock).toHaveBeenCalledTimes(1);
    expect(result.user.email).toBe(signupInput.email);
    expect(await auth.getSessionUser(generateToken())).toBeNull();
    expect(hashToken(result.token)).not.toBe(result.token);
  });
});
