import type { UserRole } from "@/generated/prisma/client";

/**
 * Pure policy: who may manage (edit/submit) a question draft.
 * Super admin may manage any question. A content manager may manage only
 * questions they uploaded. Course-department scope is checked separately
 * in the service (needs DB offerings).
 */
export function canManageQuestion(
  role: UserRole,
  uploadedBy: bigint,
  currentUserId: bigint,
): boolean {
  if (role === "super_admin") {
    return true;
  }
  if (role === "content_manager") {
    return uploadedBy === currentUserId;
  }
  return false;
}

/** Pure policy: only the super admin may publish directly. */
export function canPublishQuestion(role: UserRole): boolean {
  return role === "super_admin";
}
