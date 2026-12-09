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
