import { messages } from "@/lib/messages";
import * as dashboard from "@/server/repositories/dashboard-repository";

export interface ReviewQueueItem {
  id: string;
  courseName: string | null;
  courseCode: string;
  examYear: number;
  uploaderName: string;
  waitingLabel: string;
}

export interface ActivityItem {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  timeLabel: string;
}

export interface AdminDashboardData {
  publishedCount: number;
  inReviewCount: number;
  todaysDownloads: number;
  activeStudents30d: number;
  reviewQueue: ReviewQueueItem[];
  activity: ActivityItem[];
}

export interface ManagerDashboardData {
  draftCount: number;
  returnedCount: number;
  drafts: ReviewQueueItem[];
  returned: ReviewQueueItem[];
  activity: ActivityItem[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfToday(now: Date): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start;
}

/** Bengali relative label, e.g. "৩ ঘণ্টা আগে". Falls back to "এইমাত্র". */
export function formatRelativeBn(date: Date, now: Date): string {
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 60_000) {
    return messages.adminDashboard.justNow;
  }
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) {
    return `${new Intl.NumberFormat("bn-BD").format(minutes)} ${messages.adminDashboard.minutesAgo}`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${new Intl.NumberFormat("bn-BD").format(hours)} ${messages.adminDashboard.hoursAgo}`;
  }
  const days = Math.floor(hours / 24);
  return `${new Intl.NumberFormat("bn-BD").format(days)} ${messages.adminDashboard.daysAgo}`;
}

function toReviewItem(
  row: {
    id: bigint;
    createdAt: Date;
    courses: { code: string; nameBn: string | null };
    exams: { examYear: number };
    uploadedByUser: { name: string };
  },
  now: Date,
): ReviewQueueItem {
  return {
    id: row.id.toString(),
    courseName: row.courses.nameBn,
    courseCode: row.courses.code,
    examYear: row.exams.examYear,
    uploaderName: row.uploadedByUser.name,
    waitingLabel: formatRelativeBn(row.createdAt, now),
  };
}

function toActivity(
  rows: {
    id: bigint;
    action: string;
    entityType: string;
    createdAt: Date;
    users: { name: string } | null;
  }[],
  now: Date,
): ActivityItem[] {
  return rows.map((row) => ({
    id: row.id.toString(),
    actorName: row.users?.name ?? messages.adminDashboard.system,
    action: row.action,
    entityType: row.entityType,
    timeLabel: formatRelativeBn(row.createdAt, now),
  }));
}

/** Super-admin dashboard: global counts, review queue, recent activity. */
export async function getAdminDashboard(now: Date = new Date()): Promise<AdminDashboardData> {
  const todayStart = startOfToday(now);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY_MS);

  const [publishedCount, inReviewCount, todaysDownloads, activeStudents, queue, activity] =
    await Promise.all([
      dashboard.countPublishedQuestions(),
      dashboard.countQuestionsInReview(),
      dashboard.countDownloadsSince(todayStart),
      dashboard.countActiveStudentsSince(thirtyDaysAgo),
      dashboard.findOldestInReview(5),
      dashboard.findRecentAuditLogs(8),
    ]);

  return {
    publishedCount,
    inReviewCount,
    todaysDownloads,
    activeStudents30d: activeStudents.length,
    reviewQueue: queue.map((row) => toReviewItem(row, now)),
    activity: toActivity(activity, now),
  };
}

/** Content-manager dashboard: own drafts and returned items only. */
export async function getManagerDashboard(
  userId: bigint,
  now: Date = new Date(),
): Promise<ManagerDashboardData> {
  const [drafts, returned, activity] = await Promise.all([
    dashboard.findOwnDrafts(userId, 5),
    dashboard.findOwnReturned(userId, 5),
    dashboard.findRecentAuditLogs(8),
  ]);

  return {
    draftCount: drafts.length,
    returnedCount: returned.length,
    drafts: drafts.map((row) => toReviewItem(row, now)),
    returned: returned.map((row) => toReviewItem(row, now)),
    activity: toActivity(activity, now),
  };
}
