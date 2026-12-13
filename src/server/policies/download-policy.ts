import type { UserRole } from "@/generated/prisma/client";
import { isAccountActive, hasVerifiedEmail } from "@/server/policies/auth-policy";

/**
 * Pure download gate (UI_PLAN §6.2, DESIGN.md §6). Every download — POST
 * issue and GET fulfill — must pass this server-side; UI state is cosmetic.
 * Only an active, email-verified `student` may download. Managers and the
 * super admin are refused here too (admin preview is a separate route).
 * Future payment hooks in via `price` when `question_price > 0`.
 */

export interface DownloadUser {
  role: UserRole;
  isActive: boolean;
  deletedAt: Date | null;
  emailVerifiedAt: Date | null;
}

export interface DownloadFileContext {
  questionStatus: "draft" | "in_review" | "published" | "rejected" | "unpublished";
  questionDeletedAt: Date | null;
  fileDeletedAt: Date | null;
  format: "pdf" | "docx" | "md";
}

export interface DownloadLimits {
  /** Downloads already made today (server day). */
  todayCount: number;
  /** From settings; null/0 means unlimited. */
  dailyLimit: number | null;
  /** When the limit resets (next midnight), for the user message. */
  resetAt: Date;
  /** From settings (`question_price`). 0 = free. */
  price: number;
}

export type DownloadDecision =
  | { allowed: true; requiresPayment: boolean }
  | {
      allowed: false;
      reason:
        | "guest"
        | "forbidden-role"
        | "inactive"
        | "unverified"
        | "not-published"
        | "daily-limit"
        | "payment-required";
      resetAt?: Date;
    };

export function canDownload(
  user: DownloadUser | null,
  file: DownloadFileContext,
  limits: DownloadLimits,
): DownloadDecision {
  if (!user) {
    return { allowed: false, reason: "guest" };
  }
  if (user.role !== "student") {
    return { allowed: false, reason: "forbidden-role" };
  }
  if (!isAccountActive(user)) {
    return { allowed: false, reason: "inactive" };
  }
  if (!hasVerifiedEmail(user)) {
    return { allowed: false, reason: "unverified" };
  }
  if (
    file.questionStatus !== "published" ||
    file.questionDeletedAt !== null ||
    file.fileDeletedAt !== null
  ) {
    return { allowed: false, reason: "not-published" };
  }
  if (
    limits.dailyLimit !== null &&
    limits.dailyLimit > 0 &&
    limits.todayCount >= limits.dailyLimit
  ) {
    return { allowed: false, reason: "daily-limit", resetAt: limits.resetAt };
  }
  if (limits.price > 0) {
    return { allowed: false, reason: "payment-required" };
  }
  return { allowed: true, requiresPayment: false };
}

export function nextMidnight(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  next.setDate(next.getDate() + 1);
  return next;
}
