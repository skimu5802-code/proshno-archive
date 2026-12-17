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
  label: string;
  timeLabel: string;
}

export interface DashboardChartPoint {
  key: string;
  label: string;
  value: number;
}

export type DashboardQuestionStatus =
  | "draft"
  | "in_review"
  | "published"
  | "rejected"
  | "unpublished";

export interface DashboardStatusPoint {
  status: DashboardQuestionStatus;
  label: string;
  value: number;
}

export interface AdminDashboardData {
  publishedCount: number;
  inReviewCount: number;
  todaysDownloads: number;
  activeStudents30d: number;
  questionTrend: DashboardChartPoint[];
  downloadTrend: DashboardChartPoint[];
  questionStatuses: DashboardStatusPoint[];
  reviewQueue: ReviewQueueItem[];
  activity: ActivityItem[];
}

export interface ManagerDashboardData {
  draftCount: number;
  returnedCount: number;
  questionTrend: DashboardChartPoint[];
  questionStatuses: DashboardStatusPoint[];
  drafts: ReviewQueueItem[];
  returned: ReviewQueueItem[];
  activity: ActivityItem[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
// Keep server-side periods aligned with the Asia/Dhaka buckets used by dashboard queries.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const MONTH_COUNT = 6;
const DAY_COUNT = 7;

const QUESTION_STATUS_LABELS: {
  status: DashboardQuestionStatus;
  label: string;
}[] = [
  { status: "draft", label: messages.status.draft },
  { status: "in_review", label: messages.status.in_review },
  { status: "published", label: messages.status.published },
  { status: "rejected", label: messages.status.rejected },
  { status: "unpublished", label: messages.status.unpublished },
];

const ACTIVITY_LABELS: Record<string, string> = {
  "question.draft.create": messages.adminDashboard.activityActions.questionDraftCreate,
  "question.draft.update": messages.adminDashboard.activityActions.questionDraftUpdate,
  "question.submit": messages.adminDashboard.activityActions.questionSubmit,
  "question.publish": messages.adminDashboard.activityActions.questionPublish,
  "question.reject": messages.adminDashboard.activityActions.questionReject,
  "question.unpublish": messages.adminDashboard.activityActions.questionUnpublish,
  "question.file.attach": messages.adminDashboard.activityActions.questionFileAttach,
  "question.file.replace": messages.adminDashboard.activityActions.questionFileReplace,
  "question.file.remove": messages.adminDashboard.activityActions.questionFileRemove,
  "download.created": messages.adminDashboard.activityActions.downloadCreated,
  "course.create": messages.adminDashboard.activityActions.courseCreate,
  "course.update": messages.adminDashboard.activityActions.courseUpdate,
  "course.delete": messages.adminDashboard.activityActions.courseDelete,
  "offering.create": messages.adminDashboard.activityActions.offeringCreate,
  "offering.update": messages.adminDashboard.activityActions.offeringUpdate,
  "offering.delete": messages.adminDashboard.activityActions.offeringDelete,
  "faculty.create": messages.adminDashboard.activityActions.facultyCreate,
  "department.create": messages.adminDashboard.activityActions.departmentCreate,
  "department.update": messages.adminDashboard.activityActions.departmentUpdate,
  "department.delete": messages.adminDashboard.activityActions.departmentDelete,
  "department.activate": messages.adminDashboard.activityActions.departmentActivate,
  "department.deactivate": messages.adminDashboard.activityActions.departmentDeactivate,
  "manager.departments_update": messages.adminDashboard.activityActions.managerDepartmentsUpdate,
  "user.create_manager": messages.adminDashboard.activityActions.userCreateManager,
  "user.role_change": messages.adminDashboard.activityActions.userRoleChange,
  "user.block": messages.adminDashboard.activityActions.userBlock,
  "user.unblock": messages.adminDashboard.activityActions.userUnblock,
  "user.revoke_sessions": messages.adminDashboard.activityActions.userRevokeSessions,
  "settings.general_update": messages.adminDashboard.activityActions.settingsGeneralUpdate,
  "settings.download_update": messages.adminDashboard.activityActions.settingsDownloadUpdate,
  "import.run": messages.adminDashboard.activityActions.importRun,
  "takedown.resolve": messages.adminDashboard.activityActions.takedownResolve,
  "takedown.reject": messages.adminDashboard.activityActions.takedownReject,
};

function startOfToday(now: Date): Date {
  const dhakaNow = new Date(now.getTime() + DHAKA_OFFSET_MS);
  return new Date(
    Date.UTC(dhakaNow.getUTCFullYear(), dhakaNow.getUTCMonth(), dhakaNow.getUTCDate()) -
      DHAKA_OFFSET_MS,
  );
}

function getMonthPeriods(now: Date): DashboardChartPoint[] {
  const dhakaNow = new Date(now.getTime() + DHAKA_OFFSET_MS);

  return Array.from({ length: MONTH_COUNT }, (_, index) => {
    const month = new Date(
      Date.UTC(dhakaNow.getUTCFullYear(), dhakaNow.getUTCMonth() - (MONTH_COUNT - index - 1), 1),
    );
    const key = `${month.getUTCFullYear()}-${String(month.getUTCMonth() + 1).padStart(2, "0")}`;

    return {
      key,
      label: new Intl.DateTimeFormat("bn-BD", { timeZone: "UTC", month: "short" }).format(month),
      value: 0,
    };
  });
}

function getDayPeriods(now: Date): DashboardChartPoint[] {
  const dhakaNow = new Date(now.getTime() + DHAKA_OFFSET_MS);

  return Array.from({ length: DAY_COUNT }, (_, index) => {
    const day = new Date(
      Date.UTC(
        dhakaNow.getUTCFullYear(),
        dhakaNow.getUTCMonth(),
        dhakaNow.getUTCDate() - (DAY_COUNT - index - 1),
      ),
    );

    return {
      key: day.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("bn-BD", {
        timeZone: "UTC",
        day: "numeric",
      }).format(day),
      value: 0,
    };
  });
}

function mergePeriodCounts(
  periods: DashboardChartPoint[],
  rows: { period: string; count: bigint }[],
): DashboardChartPoint[] {
  const counts = new Map(rows.map((row) => [row.period, Number(row.count)] as const));
  return periods.map((period) => ({ ...period, value: counts.get(period.key) ?? 0 }));
}

function toQuestionStatusPoints(
  rows: Awaited<ReturnType<typeof dashboard.findQuestionStatusCounts>>,
): DashboardStatusPoint[] {
  const counts = new Map(rows.map((row) => [row.status, row._count._all] as const));
  return QUESTION_STATUS_LABELS.map(({ status, label }) => ({
    status,
    label,
    value: counts.get(status) ?? 0,
  }));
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
    label: ACTIVITY_LABELS[row.action] ?? messages.adminDashboard.activityOther,
    timeLabel: formatRelativeBn(row.createdAt, now),
  }));
}

/** Super-admin dashboard: global counts, review queue, recent activity. */
export async function getAdminDashboard(now: Date = new Date()): Promise<AdminDashboardData> {
  const todayStart = startOfToday(now);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY_MS);

  const [
    publishedCount,
    inReviewCount,
    todaysDownloads,
    activeStudents,
    queue,
    activity,
    monthlyQuestions,
    dailyDownloads,
    questionStatuses,
  ] = await Promise.all([
    dashboard.countPublishedQuestions(),
    dashboard.countQuestionsInReview(),
    dashboard.countDownloadsSince(todayStart),
    dashboard.countActiveStudentsSince(thirtyDaysAgo),
    dashboard.findOldestInReview(5),
    dashboard.findRecentAuditLogs(8),
    dashboard.findQuestionCountsByMonth(now),
    dashboard.findDownloadCountsByDay(now),
    dashboard.findQuestionStatusCounts(),
  ]);

  return {
    publishedCount,
    inReviewCount,
    todaysDownloads,
    activeStudents30d: activeStudents.length,
    questionTrend: mergePeriodCounts(getMonthPeriods(now), monthlyQuestions),
    downloadTrend: mergePeriodCounts(getDayPeriods(now), dailyDownloads),
    questionStatuses: toQuestionStatusPoints(questionStatuses),
    reviewQueue: queue.map((row) => toReviewItem(row, now)),
    activity: toActivity(activity, now),
  };
}

/** Content-manager dashboard: own drafts and returned items only. */
export async function getManagerDashboard(
  userId: bigint,
  now: Date = new Date(),
): Promise<ManagerDashboardData> {
  const [
    draftCount,
    returnedCount,
    drafts,
    returned,
    activity,
    monthlyQuestions,
    questionStatuses,
  ] = await Promise.all([
    dashboard.countOwnDrafts(userId),
    dashboard.countOwnReturned(userId),
    dashboard.findOwnDrafts(userId, 5),
    dashboard.findOwnReturned(userId, 5),
    dashboard.findRecentAuditLogs(8, userId),
    dashboard.findQuestionCountsByMonth(now, userId),
    dashboard.findQuestionStatusCounts(userId),
  ]);

  return {
    draftCount,
    returnedCount,
    questionTrend: mergePeriodCounts(getMonthPeriods(now), monthlyQuestions),
    questionStatuses: toQuestionStatusPoints(questionStatuses),
    drafts: drafts.map((row) => toReviewItem(row, now)),
    returned: returned.map((row) => toReviewItem(row, now)),
    activity: toActivity(activity, now),
  };
}
