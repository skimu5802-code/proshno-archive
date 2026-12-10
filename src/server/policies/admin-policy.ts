import type { UserRole } from "@/generated/prisma/client";

export function hasCompletedTwoFactor(
  sessionTwoFactorAt: Date | null,
  enrolledAt: Date | null,
): boolean {
  return sessionTwoFactorAt !== null && enrolledAt !== null;
}

/** Pure policy: admin access requires a super admin and a 2FA-completed session. */
export function canAccessAdmin(
  role: UserRole,
  sessionTwoFactorAt: Date | null,
  enrolledAt: Date | null,
): boolean {
  return role === "super_admin" && hasCompletedTwoFactor(sessionTwoFactorAt, enrolledAt);
}

/**
 * Whether 2FA is currently enforced for super admins. Controlled by
 * ADMIN_2FA_REQUIRED (default false while the panel is being built out);
 * when false, a password-authenticated super-admin session is enough.
 */
export function isAdminTwoFactorRequired(admin2faRequired: boolean): boolean {
  return admin2faRequired;
}

/** Pure policy: super-admin access, with 2FA only when enforcement is on. */
export function canAccessAdminWithPolicy(
  role: UserRole,
  sessionTwoFactorAt: Date | null,
  enrolledAt: Date | null,
  admin2faRequired: boolean,
): boolean {
  if (role !== "super_admin") {
    return false;
  }
  if (!isAdminTwoFactorRequired(admin2faRequired)) {
    return true;
  }
  return hasCompletedTwoFactor(sessionTwoFactorAt, enrolledAt);
}
