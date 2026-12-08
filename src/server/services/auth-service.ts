import { hash, verify } from "@node-rs/argon2";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { DevMailAdapter } from "@/server/adapters/mail/dev-mail-adapter";
import type { MailAdapter } from "@/server/adapters/mail/mail-adapter";
import { getEnv } from "@/server/env";
import { hasVerifiedEmail, isAccountActive } from "@/server/policies/auth-policy";
import * as authTokens from "@/server/repositories/auth-token-repository";
import * as sessions from "@/server/repositories/session-repository";
import * as users from "@/server/repositories/user-repository";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors/app-error";
import type { SignupInput, LoginInput } from "@/server/validators/auth";
import type { User } from "@/generated/prisma/client";

const EMAIL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const mail: MailAdapter = new DevMailAdapter();

export interface SessionUser {
  publicId: string;
  name: string;
  email: string;
  role: User["role"];
  emailVerifiedAt: Date | null;
}

export interface SignupResult {
  userId: bigint;
  publicId: string;
  token: string;
  verificationUrl: string;
}

export interface LoginResult {
  token: string;
  expiresAt: Date;
  user: SessionUser;
}

function toSessionUser(user: User): SessionUser {
  return {
    publicId: user.publicId,
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerifiedAt: user.emailVerifiedAt,
  };
}

async function uniquePublicId(): Promise<string> {
  let publicId = generatePublicId();
  for (let attempt = 0; attempt < 3 && (await users.findUserByPublicId(publicId)); attempt++) {
    publicId = generatePublicId();
  }
  return publicId;
}

async function issueEmailVerification(user: User): Promise<SignupResult> {
  const token = generateToken();
  await authTokens.createAuthToken({
    userId: user.id,
    type: "email_verify",
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS),
  });
  const verificationUrl = `${getEnv().APP_URL}/verify-email?token=${token}`;
  await mail.sendVerificationEmail({ to: user.email, url: verificationUrl });
  return { userId: user.id, publicId: user.publicId, token, verificationUrl };
}

export async function signup(input: SignupInput): Promise<SignupResult> {
  if (await users.findUserByEmail(input.email)) {
    throw new ConflictError(messages.errors.emailExists);
  }
  // @node-rs/argon2 defaults to Argon2id (see its Options documentation).
  const passwordHash = await hash(input.password);
  const user = await users.createUser({
    publicId: await uniquePublicId(),
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
  });
  return issueEmailVerification(user);
}

export async function verifyEmail(rawToken: string): Promise<{ userId: bigint }> {
  const record = await authTokens.findAuthTokenByHash(hashToken(rawToken));
  if (!record || record.type !== "email_verify") {
    throw new ValidationError(messages.errors.invalidToken);
  }
  if (record.usedAt) {
    throw new ValidationError(messages.errors.usedToken);
  }
  if (record.expiresAt <= new Date()) {
    throw new ValidationError(messages.errors.expiredToken);
  }
  await users.completeEmailVerification(record.id, record.userId, new Date());
  return { userId: record.userId };
}

export async function resendVerification(email: string): Promise<void> {
  const user = await users.findUserByEmail(email);
  if (!user || hasVerifiedEmail(user)) {
    return;
  }
  await authTokens.revokeUnusedTokens(user.id, "email_verify", new Date());
  await issueEmailVerification(user);
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await users.findUserByEmail(input.email);
  if (!user) {
    throw new UnauthorizedError(messages.errors.invalidCredentials);
  }
  if (!isAccountActive(user)) {
    throw new ForbiddenError(messages.errors.inactive);
  }
  if (!hasVerifiedEmail(user)) {
    throw new ForbiddenError(messages.errors.unverified);
  }
  if (!user.passwordHash || !(await verify(user.passwordHash, input.password))) {
    throw new UnauthorizedError(messages.errors.invalidCredentials);
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await sessions.createSession({ id: hashToken(token), userId: user.id, expiresAt });
  await users.updateLastLogin(user.id, new Date());
  return { token, expiresAt, user: toSessionUser(user) };
}

export async function getSessionUser(rawToken: string | undefined): Promise<SessionUser | null> {
  if (!rawToken) {
    return null;
  }
  const session = await sessions.findActiveSession(hashToken(rawToken));
  if (!session || !isAccountActive(session.users)) {
    return null;
  }
  return toSessionUser(session.users);
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) {
    return;
  }
  await sessions.revokeSession(hashToken(rawToken), new Date());
}
