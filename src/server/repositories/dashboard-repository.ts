import { getPrisma } from "@/server/db/client";

const reviewItemSelect = {
  id: true,
  status: true,
  createdAt: true,
  courses: { select: { code: true, nameBn: true } },
  exams: { select: { examYear: true } },
  uploadedByUser: { select: { name: true } },
} as const;

export function countPublishedQuestions() {
  return getPrisma().question.count({
    where: { status: "published", deletedAt: null },
  });
}

export function countQuestionsInReview() {
  return getPrisma().question.count({
    where: { status: "in_review", deletedAt: null },
  });
}

export function countDownloadsSince(since: Date) {
  return getPrisma().download.count({ where: { createdAt: { gte: since } } });
}

/** Distinct students who downloaded at least once since the given date. */
export function countActiveStudentsSince(since: Date) {
  return getPrisma().download.groupBy({
    by: ["userId"],
    where: { createdAt: { gte: since } },
  });
}

/** Oldest questions waiting for review, oldest first. */
export function findOldestInReview(limit: number) {
  return getPrisma().question.findMany({
    where: { status: "in_review", deletedAt: null },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: reviewItemSelect,
  });
}

/** A manager's own drafts, newest first. */
export function findOwnDrafts(userId: bigint, limit: number) {
  return getPrisma().question.findMany({
    where: { status: "draft", deletedAt: null, uploadedBy: userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: reviewItemSelect,
  });
}

/** A manager's own returned (rejected) items, newest first. */
export function findOwnReturned(userId: bigint, limit: number) {
  return getPrisma().question.findMany({
    where: { status: "rejected", deletedAt: null, uploadedBy: userId },
    orderBy: { reviewedAt: "desc" },
    take: limit,
    select: reviewItemSelect,
  });
}

export function findRecentAuditLogs(limit: number) {
  return getPrisma().auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      action: true,
      entityType: true,
      createdAt: true,
      users: { select: { name: true } },
    },
  });
}
