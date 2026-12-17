import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, Clock3, Download, Inbox, Plus, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import {
  DownloadsTrendChart,
  MonthlyQuestionsChart,
  QuestionStatusChart,
} from "@/components/admin/dashboard-charts";
import { StatCard, StatCardSkeleton } from "@/components/admin/stat-card";
import { messages } from "@/lib/messages";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";
import {
  getAdminDashboard,
  getManagerDashboard,
  type ActivityItem,
  type ReviewQueueItem,
} from "@/server/services/dashboard-service";

function ReviewRow({
  item,
  hrefBase = "/admin/review",
  showUploader = true,
}: {
  item: ReviewQueueItem;
  hrefBase?: "/admin/review" | "/admin/questions";
  showUploader?: boolean;
}) {
  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        href={`${hrefBase}/${item.id}`}
        className="flex min-h-12 items-center gap-3 rounded-control px-2 py-2 transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-medium text-text">
            {item.courseName ?? item.courseCode}
          </span>
          <span className="block truncate text-small text-text-muted">
            <span lang="en" className="font-latin tabular-nums">
              {item.courseCode}
            </span>{" "}
            ·{" "}
            <span lang="en" className="font-latin tabular-nums">
              {item.examYear}
            </span>
            {showUploader ? ` · ${messages.adminDashboard.uploader}: ${item.uploaderName}` : ""}
          </span>
        </span>
        <span className="shrink-0 text-small text-text-muted">
          {messages.adminDashboard.waiting}: {item.waitingLabel}
        </span>
      </Link>
    </li>
  );
}

function ActivityList({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <p className="px-3 py-4 text-small text-text-muted">
        {messages.adminDashboard.activityEmpty}
      </p>
    );
  }
  return (
    <ul className="flex flex-col">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-3 border-b border-border px-2 py-2.5 last:border-b-0"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-small font-medium text-text">
              {item.label}
            </span>
            <span className="block truncate text-caption text-text-muted">
              {item.actorName}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-caption text-text-muted">
            <Clock3 aria-hidden="true" className="size-3.5" />
            {item.timeLabel}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DashboardActions() {
  return (
    <div className="flex justify-end">
      <Button asChild size="md">
        <Link href="/admin/questions/new">
          <Plus aria-hidden="true" />
          {messages.adminDashboard.addQuestion}
        </Link>
      </Button>
    </div>
  );
}

function PanelHeading({
  title,
  href,
}: {
  title: string;
  href?: string;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border px-4 py-3 md:px-5">
      <h2 className="text-h3 font-semibold">{title}</h2>
      {href ? (
        <Link
          href={href}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control px-2 text-small font-medium text-primary hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {messages.adminDashboard.viewAll}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

async function AdminDashboardBody() {
  const data = await getAdminDashboard();

  return (
    <div className="flex flex-col gap-3">
      <DashboardActions />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label={messages.adminDashboard.publishedQuestions}
          value={data.publishedCount}
          icon={<BookOpen aria-hidden="true" />}
          tone="success"
        />
        <StatCard
          label={messages.adminDashboard.awaitingReview}
          value={data.inReviewCount}
          icon={<Clock3 aria-hidden="true" />}
          tone="warning"
          href="/admin/review"
        />
        <StatCard
          label={messages.adminDashboard.todaysDownloads}
          value={data.todaysDownloads}
          icon={<Download aria-hidden="true" />}
          tone="primary"
        />
        <StatCard
          label={messages.adminDashboard.activeStudents}
          value={data.activeStudents30d}
          icon={<Users aria-hidden="true" />}
          tone="neutral"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-12">
        <MonthlyQuestionsChart
          points={data.questionTrend}
          className="md:col-span-2 xl:col-span-6"
        />
        <DownloadsTrendChart points={data.downloadTrend} className="xl:col-span-3" />
        <QuestionStatusChart points={data.questionStatuses} className="xl:col-span-3" />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-12">
        <Card className="gap-0 overflow-hidden py-0 xl:col-span-7">
          <PanelHeading title={messages.adminDashboard.reviewQueueTitle} href="/admin/review" />
          <CardContent className="px-3 py-2 md:px-4">
            {data.reviewQueue.length === 0 ? (
              <EmptyState
                title={messages.adminDashboard.reviewQueueEmpty}
                className="gap-2 px-4 py-5"
              />
            ) : (
              <ul className="flex flex-col">
                {data.reviewQueue.map((item) => (
                  <ReviewRow key={item.id} item={item} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden py-0 xl:col-span-5">
          <PanelHeading title={messages.adminDashboard.activityTitle} href="/admin/audit" />
          <CardContent className="px-3 py-2 md:px-4">
            <ActivityList items={data.activity} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function ManagerDashboardBody({ userId }: { userId: bigint }) {
  const data = await getManagerDashboard(userId);

  return (
    <div className="flex flex-col gap-3">
      <DashboardActions />

      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <StatCard
          label={messages.adminDashboard.myDrafts}
          value={data.draftCount}
          icon={<BookOpen aria-hidden="true" />}
          tone="neutral"
          href="/admin/questions"
        />
        <StatCard
          label={messages.adminDashboard.returned}
          value={data.returnedCount}
          icon={<Inbox aria-hidden="true" />}
          tone="danger"
          href="/admin/questions"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <MonthlyQuestionsChart points={data.questionTrend} />
        <QuestionStatusChart points={data.questionStatuses} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Card className="gap-0 overflow-hidden py-0">
          <PanelHeading title={messages.adminDashboard.myDrafts} href="/admin/questions" />
          <CardContent className="px-3 py-2 md:px-4">
            {data.drafts.length === 0 ? (
              <EmptyState
                title={messages.adminDashboard.draftsEmpty}
                className="gap-2 px-4 py-5"
              />
            ) : (
              <ul className="flex flex-col">
                {data.drafts.map((item) => (
                  <ReviewRow
                    key={item.id}
                    item={item}
                    hrefBase="/admin/questions"
                    showUploader={false}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden py-0">
          <PanelHeading title={messages.adminDashboard.returned} href="/admin/questions" />
          <CardContent className="px-3 py-2 md:px-4">
            {data.returned.length === 0 ? (
              <p className="px-3 py-4 text-small text-text-muted">
                {messages.adminDashboard.returnedEmpty}
              </p>
            ) : (
              <ul className="flex flex-col">
                {data.returned.map((item) => (
                  <ReviewRow
                    key={item.id}
                    item={item}
                    hrefBase="/admin/questions"
                    showUploader={false}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <PanelHeading title={messages.adminDashboard.activityTitle} />
        <CardContent className="px-3 py-2 md:px-4">
          <ActivityList items={data.activity} />
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardSkeleton({
  layout = "initial",
}: {
  layout?: "initial" | "admin" | "manager";
}) {
  const statCount = layout === "admin" ? 4 : 2;
  const chartCount = layout === "admin" ? 3 : 2;
  const panelCount = layout === "manager" ? 3 : 2;

  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="flex justify-end">
        <span className="h-10 w-36 animate-pulse rounded-control bg-surface-2" />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: statCount }, (_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: chartCount }, (_, index) => (
          <Card
            key={index}
            className={`gap-0 overflow-hidden py-0 ${
              layout === "admin" && index === 0 ? "md:col-span-2 xl:col-span-1" : ""
            }`}
          >
            <CardContent className="flex flex-col gap-3 p-3">
              <span className="h-4 w-28 animate-pulse rounded-control bg-surface-2" />
              <span className="h-28 animate-pulse rounded-control bg-surface-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: panelCount }, (_, index) => (
          <Card
            key={index}
            className={`gap-0 overflow-hidden py-0 ${
              layout === "manager" && index === 2 ? "md:col-span-2" : ""
            }`}
          >
            <CardContent className="flex flex-col gap-3 p-3">
              <span className="h-4 w-36 animate-pulse rounded-control bg-surface-2" />
              <span className="h-24 animate-pulse rounded-control bg-surface-2" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function DashboardForSession() {
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin");
    }
    throw error;
  }

  const role = session.user.role;
  if (role !== "super_admin" && role !== "content_manager") {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  return (
    <Suspense
      fallback={<DashboardSkeleton layout={role === "super_admin" ? "admin" : "manager"} />}
    >
      {role === "super_admin" ? (
        <AdminDashboardBody />
      ) : (
        <ManagerDashboardBody userId={session.userId} />
      )}
    </Suspense>
  );
}

export function AdminDashboardContent() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardForSession />
    </Suspense>
  );
}
