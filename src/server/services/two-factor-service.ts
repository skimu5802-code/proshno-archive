import QRCode from "qrcode";
import { decryptSecret, encryptSecret, generateToken, hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { buildTotpUri, generateTotpSecret, verifyTotpCode } from "@/lib/totp";
import { getEnv } from "@/server/env";
import { ForbiddenError, ValidationError } from "@/server/errors/app-error";
import { isAccountActive } from "@/server/policies/auth-policy";
import * as sessions from "@/server/repositories/session-repository";
import * as twoFactors from "@/server/repositories/two-factor-repository";
import { enforceRateLimit } from "@/server/services/rate-limit-service";
import { totpCodeSchema, twoFactorCodeSchema } from "@/server/validators/admin";

const RECOVERY_CODE_COUNT = 10;

interface PendingAdmin {
  userId: bigint;
  email: string;
  sessionId: string;
}

function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-F0-9]/g, "");
}

function recoveryCodeHash(code: string): string {
  return hashToken(normalizeRecoveryCode(code));
}

function generateRecoveryCodes(): string[] {
  const codes: string[] = [];
  while (codes.length < RECOVERY_CODE_COUNT) {
    const raw = generateToken().slice(0, 12).toUpperCase();
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`);
  }
  return codes;
}

/** Only a password-authenticated super admin still pending 2FA may use these actions. */
async function requirePendingAdmin(rawToken: string | undefined): Promise<PendingAdmin> {
  const sessionId = rawToken ? hashToken(rawToken) : "";
  const session = await sessions.findActiveSessionForAdmin(sessionId);
  if (
    !session ||
    !isAccountActive(session.users) ||
    session.users.role !== "super_admin" ||
    session.twoFactorAt !== null
  ) {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  return { userId: session.users.id, email: session.users.email, sessionId: session.id };
}

/**
 * Panel guard: any authenticated super-admin session may manage 2FA from
 * /admin/settings, including re-setup after enrollment. Used while
 * ADMIN_2FA_REQUIRED is off; the pending-only guard above stays for the
 * login-time verify/confirm flow.
 */
async function requirePanelAdmin(rawToken: string | undefined): Promise<PendingAdmin> {
  const sessionId = rawToken ? hashToken(rawToken) : "";
  const session = await sessions.findActiveSessionForAdmin(sessionId);
  if (!session || !isAccountActive(session.users) || session.users.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  return { userId: session.users.id, email: session.users.email, sessionId: session.id };
}

export interface TwoFactorStatus {
  enrolled: boolean;
  enabledAt: Date | null;
  required: boolean;
}

/** Current 2FA enrollment state for the settings panel. */
export async function getTwoFactorStatus(rawToken: string | undefined): Promise<TwoFactorStatus> {
  const admin = await requirePanelAdmin(rawToken);
  const record = await twoFactors.findTwoFactor(admin.userId);
  return {
    enrolled: record?.enabledAt != null,
    enabledAt: record?.enabledAt ?? null,
    required: getEnv().ADMIN_2FA_REQUIRED,
  };
}

function encryptionKey(): string {
  const key = getEnv().TOTP_ENCRYPTION_KEY;
  if (!key) {
    throw new ValidationError(messages.errors.twoFactorUnavailable);
  }
  return key;
}

function readSecret(encrypted: string): string {
  return decryptSecret(encrypted, encryptionKey());
}

export async function setupTwoFactor(rawToken: string | undefined): Promise<{
  secret: string;
  uri: string;
  qrDataUrl: string;
  recoveryCodes: string[];
}> {
  const admin = await requirePanelAdmin(rawToken);
  const secret = generateTotpSecret();
  const recoveryCodes = generateRecoveryCodes();
  await twoFactors.saveTwoFactorSetup({
    userId: admin.userId,
    secretEncrypted: encryptSecret(secret, encryptionKey()),
    recoveryCodeHashes: recoveryCodes.map(recoveryCodeHash),
  });
  const uri = buildTotpUri(
    secret,
    admin.email,
    getEnv().NEXT_PUBLIC_SITE_NAME ?? messages.site.name,
  );
  const qrDataUrl = await QRCode.toDataURL(uri);
  return { secret, uri, qrDataUrl, recoveryCodes };
}

export async function confirmTwoFactor(rawToken: string | undefined, code: string): Promise<void> {
  const admin = await requirePanelAdmin(rawToken);
  enforceRateLimit("twoFactor", admin.sessionId);
  const parsed = totpCodeSchema.safeParse({ code });
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput);
  }
  const record = await twoFactors.findTwoFactor(admin.userId);
  if (!record) {
    throw new ValidationError(messages.errors.twoFactorSetupRequired);
  }
  if (!verifyTotpCode(readSecret(record.secretEncrypted), parsed.data.code)) {
    throw new ValidationError(messages.errors.invalidTwoFactorCode);
  }
  await twoFactors.enableTwoFactorForSession({
    userId: admin.userId,
    sessionId: admin.sessionId,
    at: new Date(),
  });
}

/** Regenerates recovery codes for an enrolled super admin (panel action). */
export async function regenerateRecoveryCodes(
  rawToken: string | undefined,
): Promise<{ recoveryCodes: string[] }> {
  const admin = await requirePanelAdmin(rawToken);
  const record = await twoFactors.findTwoFactor(admin.userId);
  if (!record || record.enabledAt === null) {
    throw new ValidationError(messages.errors.twoFactorSetupRequired);
  }
  enforceRateLimit("twoFactor", admin.sessionId);
  const recoveryCodes = generateRecoveryCodes();
  await twoFactors.saveTwoFactorSetup({
    userId: admin.userId,
    secretEncrypted: record.secretEncrypted,
    recoveryCodeHashes: recoveryCodes.map(recoveryCodeHash),
  });
  return { recoveryCodes };
}

export async function verifyTwoFactor(rawToken: string | undefined, code: string): Promise<void> {
  const admin = await requirePendingAdmin(rawToken);
  enforceRateLimit("twoFactor", admin.sessionId);
  const parsed = twoFactorCodeSchema.safeParse({ code });
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput);
  }

  const normalized = normalizeRecoveryCode(parsed.data.code);
  if (normalized.length === 12 && /^[A-F0-9]{12}$/.test(normalized)) {
    const consumed = await twoFactors.completeWithRecoveryCode({
      userId: admin.userId,
      sessionId: admin.sessionId,
      codeHash: hashToken(normalized),
      at: new Date(),
    });
    if (!consumed) {
      throw new ValidationError(messages.errors.invalidTwoFactorCode);
    }
    return;
  }

  const totp = totpCodeSchema.safeParse({ code: parsed.data.code });
  if (!totp.success) {
    throw new ValidationError(messages.errors.invalidTwoFactorCode);
  }
  const record = await twoFactors.findTwoFactor(admin.userId);
  if (!record || record.enabledAt === null) {
    throw new ValidationError(messages.errors.twoFactorSetupRequired);
  }
  if (!verifyTotpCode(readSecret(record.secretEncrypted), totp.data.code)) {
    throw new ValidationError(messages.errors.invalidTwoFactorCode);
  }
  await sessions.markSessionTwoFactorComplete(admin.sessionId, new Date());
}
