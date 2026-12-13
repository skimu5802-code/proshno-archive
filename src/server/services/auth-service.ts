import { hash, verify } from "@node-rs/argon2";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { DevMailAdapter } from "@/server/adapters/mail/dev-mail-adapter";
import type { MailAdapter } from "@/server/adapters/mail/mail-adapter";
import { ResendMailAdapter } from "@/server/adapters/mail/resend-mail-adapter";
import { PASSWORD_RESET_TTL_MS } from "@/server/config";
import { getEnv } from "@/server/env";
import { canAccessAdminWithPolicy } from "@/server/policies/admin-policy";
import { hasVerifiedEmail, isAccountActive } from "@/server/policies/auth-policy";
import { canAccessRoute, type HttpMethod } from "@/server/policies/route-access-policy";
import { enforceRateLimit } from "@/server/services/rate-limit-service";
import * as authTokens from "@/server/repositories/auth-token-repository";
import * as oauthAccounts from "@/server/repositories/oauth-account-repository";
import * as sessions from "@/server/repositories/session-repository";
import * as users from "@/server/repositories/user-repository";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors/app-error";
import type { SignupInput, LoginInput } from "@/server/validators/auth";
import type { User, UserRole } from "@/generated/prisma/client";

const EMAIL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Precomputed Argon2id hash so unknown/passwordless accounts cost the same to check. */
const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$7WxHGbRBM2/1HGsO8miplA$pbIbWT0qhpP0GY/TEXOoHkih+M4UD0Ic+wQ2K9Ae8fc";

let cachedMailAdapter: MailAdapter | null = null;

function getMailAdapter(): MailAdapter {
  if (cachedMailAdapter) {
    return cachedMailAdapter;
  }
  const env = getEnv();
  const adapter: MailAdapter =
    env.NODE_ENV === "test" || !env.RESEND_API_KEY ? new DevMailAdapter() : new ResendMailAdapter();
  cachedMailAdapter = adapter;
  return adapter;
}

export interface SessionUser {
  id: bigint;
  publicId: string;
  name: string;
  email: string;
  phone: string | null;
  role: User["role"];
  emailVerifiedAt: Date | null;
  isActive: boolean;
  deletedAt: Date | null;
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
  requiresTwoFactor: boolean;
}

export interface PasswordResetRequestResult {
  token: string;
  resetUrl: string;
}

function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    publicId: user.publicId,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerifiedAt: user.emailVerifiedAt,
    isActive: user.isActive,
    deletedAt: user.deletedAt,
  };
}

export async function uniquePublicId(): Promise<string> {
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
  await getMailAdapter().sendVerificationEmail({ to: user.email, url: verificationUrl });
  return { userId: user.id, publicId: user.publicId, token, verificationUrl };
}

export async function signup(input: SignupInput): Promise<SignupResult> {
  enforceRateLimit("signup", input.email.toLowerCase());
  if (await users.findUserByEmail(input.email)) {
    throw new ConflictError(messages.errors.emailExists);
  }
  // @node-rs/argon2 defaults to Argon2id (see its Options documentation).
  const passwordHash = await hash(input.password);
  const user = await users.createUser({
    publicId: await uniquePublicId(),
    name: input.name,
    email: input.email,
    phone: typeof input.phone === "string" ? input.phone : undefined,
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
  enforceRateLimit("resendVerification", email.toLowerCase());
  const user = await users.findUserByEmail(email);
  if (!user || hasVerifiedEmail(user)) {
    return;
  }
  await authTokens.revokeUnusedTokens(user.id, "email_verify", new Date());
  await issueEmailVerification(user);
}

export async function login(input: LoginInput): Promise<LoginResult> {
  enforceRateLimit("login", input.email.toLowerCase());
  const user = await users.findUserByEmail(input.email);
  // Always run one verification so unknown emails and passwordless accounts
  // take the same time as a real password check.
  const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const passwordMatches = await verify(passwordHash, input.password);
  if (!user || !user.passwordHash || !passwordMatches) {
    throw new UnauthorizedError(messages.errors.invalidCredentials);
  }
  // Account state is only disclosed after the password has matched.
  if (!isAccountActive(user)) {
    throw new ForbiddenError(messages.errors.inactive);
  }
  if (!hasVerifiedEmail(user)) {
    throw new ForbiddenError(messages.errors.unverified);
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await sessions.createSession({ id: hashToken(token), userId: user.id, expiresAt });
  await users.updateLastLogin(user.id, new Date());
  return {
    token,
    expiresAt,
    user: toSessionUser(user),
    requiresTwoFactor: user.role === "super_admin" && getEnv().ADMIN_2FA_REQUIRED,
  };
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

/** Banner-safe session read for the question page: returns the user or null without throwing. */
export async function getSessionUserForBanner(
  rawToken: string | undefined,
): Promise<SessionUser | null> {
  return getSessionUser(rawToken);
}

/** Download gate user: full account status, server-side only. */
export async function getSessionUserForDownload(
  rawToken: string | undefined,
): Promise<SessionUser | null> {
  return getSessionUser(rawToken);
}

export async function requestPasswordReset(
  email: string,
): Promise<PasswordResetRequestResult | null> {
  enforceRateLimit("passwordReset", email.toLowerCase());
  const user = await users.findUserByEmail(email);
  if (!user || !isAccountActive(user)) {
    return null;
  }
  await authTokens.revokeUnusedTokens(user.id, "password_reset", new Date());
  const token = generateToken();
  await authTokens.createAuthToken({
    userId: user.id,
    type: "password_reset",
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  });
  const resetUrl = `${getEnv().APP_URL}/reset-password?token=${token}`;
  await getMailAdapter().sendPasswordResetEmail({ to: user.email, url: resetUrl });
  return { token, resetUrl };
}

export async function resetPassword(
  rawToken: string,
  newPassword: string,
): Promise<{ userId: bigint }> {
  const record = await authTokens.findAuthTokenByHash(hashToken(rawToken));
  if (!record || record.type !== "password_reset") {
    throw new ValidationError(messages.errors.invalidToken);
  }
  if (record.usedAt) {
    throw new ValidationError(messages.errors.usedToken);
  }
  if (record.expiresAt <= new Date()) {
    throw new ValidationError(messages.errors.expiredToken);
  }
  const passwordHash = await hash(newPassword);
  await users.completePasswordReset(record.id, record.userId, passwordHash, new Date());
  return { userId: record.userId };
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) {
    return;
  }
  await sessions.revokeSession(hashToken(rawToken), new Date());
}

export interface GoogleLoginInput {
  email: string;
  name: string;
  googleSub: string;
  picture?: string;
}

/** Signs in (or creates) a user from a Google id token whose email is already verified. */
export async function loginWithGoogle(input: GoogleLoginInput): Promise<LoginResult> {
  enforceRateLimit("login", input.email.toLowerCase());
  const verifiedAt = new Date();

  const linked = await oauthAccounts.findOAuthAccount("google", input.googleSub);
  let user: User;
  if (linked) {
    user = linked.users;
  } else {
    const existing = await users.findUserByEmail(input.email);
    if (existing) {
      const wasEmailVerified = hasVerifiedEmail(existing);
      await oauthAccounts.linkOAuthAccount({
        userId: existing.id,
        provider: "google",
        providerAccountId: input.googleSub,
        verifiedAt,
        wasEmailVerified,
      });
      user = wasEmailVerified
        ? existing
        : { ...existing, emailVerifiedAt: verifiedAt, passwordHash: null };
    } else {
      user = await users.createGoogleUser({
        publicId: await uniquePublicId(),
        name: input.name,
        email: input.email,
        verifiedAt,
        googleSub: input.googleSub,
      });
    }
  }

  if (!isAccountActive(user)) {
    throw new ForbiddenError(messages.errors.inactive);
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await sessions.createSession({ id: hashToken(token), userId: user.id, expiresAt });
  await users.updateLastLogin(user.id, new Date());
  return {
    token,
    expiresAt,
    user: toSessionUser(user),
    requiresTwoFactor: user.role === "super_admin" && getEnv().ADMIN_2FA_REQUIRED,
  };
}

/** Route-level guard: rejects a missing/invalid session with 401. */
export async function requireUser(rawToken: string | undefined): Promise<SessionUser> {
  const user = await getSessionUser(rawToken);
  if (!user) {
    throw new UnauthorizedError(messages.errors.unauthorized);
  }
  return user;
}

/** Route-level guard: rejects an authenticated user without one of the required roles with 403. */
export async function requireRole(
  rawToken: string | undefined,
  roles: readonly UserRole[],
): Promise<SessionUser> {
  const user = await requireUser(rawToken);
  if (!roles.includes(user.role)) {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  return user;
}

/**
 * Route-level guard backed by the pure route-access policy. Returns null for a
 * permitted guest, otherwise the authenticated user. Never trusts a client role.
 */
export async function requireRouteAccess(
  rawToken: string | undefined,
  method: HttpMethod,
  path: string,
): Promise<SessionUser | null> {
  const user = await getSessionUser(rawToken);
  if (!canAccessRoute(user?.role ?? "guest", method, path)) {
    if (user) {
      throw new ForbiddenError(messages.errors.forbidden);
    }
    throw new UnauthorizedError(messages.errors.unauthorized);
  }
  return user;
}

export interface AdminSession {
  user: SessionUser;
  sessionId: string;
}

/** Used by every /admin page and /api/v1/admin route; never trusts a client-supplied role. */
export async function requireAdminSession(rawToken: string | undefined): Promise<AdminSession> {
  const session = await sessions.findActiveSessionForAdmin(rawToken ? hashToken(rawToken) : "");
  if (!session || !isAccountActive(session.users)) {
    throw new UnauthorizedError(messages.errors.unauthorized);
  }
  const enrolledAt = session.users.twoFactor?.enabledAt ?? null;
  if (
    !canAccessAdminWithPolicy(
      session.users.role,
      session.twoFactorAt,
      enrolledAt,
      getEnv().ADMIN_2FA_REQUIRED,
    )
  ) {
    throw new ForbiddenError(messages.errors.twoFactorRequired);
  }
  return { user: toSessionUser(session.users), sessionId: session.id };
}

export interface AdminAreaSession {
  user: SessionUser;
  userId: bigint;
  sessionId: string;
}

/**
 * Guard for the whole /admin area (pages). Content managers and the super
 * admin may enter; the super admin additionally needs a 2FA-completed
 * session (same check as requireAdminSession). Students get 403.
 */
export async function requireAdminAreaSession(
  rawToken: string | undefined,
): Promise<AdminAreaSession> {
  const session = await sessions.findActiveSessionForAdmin(rawToken ? hashToken(rawToken) : "");
  if (!session || !isAccountActive(session.users)) {
    throw new UnauthorizedError(messages.errors.unauthorized);
  }
  const role = session.users.role;
  if (role !== "content_manager" && role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  if (role === "super_admin") {
    const enrolledAt = session.users.twoFactor?.enabledAt ?? null;
    if (
      !canAccessAdminWithPolicy(role, session.twoFactorAt, enrolledAt, getEnv().ADMIN_2FA_REQUIRED)
    ) {
      throw new ForbiddenError(messages.errors.twoFactorRequired);
    }
  }
  return { user: toSessionUser(session.users), userId: session.users.id, sessionId: session.id };
}
