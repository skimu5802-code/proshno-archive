import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

type DashboardPeriodCountRow = {
  period: string;
  count: bigint;
};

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

export function findQuestionCountsByMonth(now: Date, uploadedBy?: bigint) {
  const uploaderFilter =
    uploadedBy === undefined ? Prisma.empty : Prisma.sql`AND q.uploaded_by = ${uploadedBy}`;

  return getPrisma().$queryRaw<DashboardPeriodCountRow[]>(
    Prisma.sql`
      SELECT
        to_char(date_trunc('month', q.created_at AT TIME ZONE 'Asia/Dhaka'), 'YYYY-MM') AS period,
        COUNT(*)::bigint AS count
      FROM questions q
      WHERE q.deleted_at IS NULL
        AND q.created_at >= (
          date_trunc('month', ${now}::timestamptz AT TIME ZONE 'Asia/Dhaka') - interval '5 months'
        ) AT TIME ZONE 'Asia/Dhaka'
        AND q.created_at < (
          date_trunc('month', ${now}::timestamptz AT TIME ZONE 'Asia/Dhaka') + interval '1 month'
        ) AT TIME ZONE 'Asia/Dhaka'
        ${uploaderFilter}
      GROUP BY period
      ORDER BY period
    `,
  );
}

export function findDownloadCountsByDay(now: Date) {
  return getPrisma().$queryRaw<DashboardPeriodCountRow[]>(
    Prisma.sql`
      SELECT
        to_char(d.created_at AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM-DD') AS period,
        COUNT(*)::bigint AS count
      FROM downloads d
      WHERE d.created_at >= (
        date_trunc('day', ${now}::timestamptz AT TIME ZONE 'Asia/Dhaka') - interval '6 days'
      ) AT TIME ZONE 'Asia/Dhaka'
        AND d.created_at < (
          date_trunc('day', ${now}::timestamptz AT TIME ZONE 'Asia/Dhaka') + interval '1 day'
        ) AT TIME ZONE 'Asia/Dhaka'
      GROUP BY period
      ORDER BY period
    `,
  );
}

export function findQuestionStatusCounts(uploadedBy?: bigint) {
  return getPrisma().question.groupBy({
    by: ["status"],
    where: {
      deletedAt: null,
      ...(uploadedBy === undefined ? {} : { uploadedBy }),
    },
    _count: { _all: true },
  });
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

export function countOwnDrafts(userId: bigint) {
  return getPrisma().question.count({
    where: { status: "draft", deletedAt: null, uploadedBy: userId },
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

export function countOwnReturned(userId: bigint) {
  return getPrisma().question.count({
    where: { status: "rejected", deletedAt: null, uploadedBy: userId },
  });
}

export function findRecentAuditLogs(limit: number, actorId?: bigint) {
  return getPrisma().auditLog.findMany({
    ...(actorId === undefined ? {} : { where: { actorId } }),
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
