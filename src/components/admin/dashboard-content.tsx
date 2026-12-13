import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Clock3, Download, Inbox, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard, StatCardSkeleton, formatCountBn } from "@/components/admin/stat-card";
import { messages } from "@/lib/messages";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";
import {
  getAdminDashboard,
  getManagerDashboard,
  type ReviewQueueItem,
} from "@/server/services/dashboard-service";

function ReviewRow({ item }: { item: ReviewQueueItem }) {
  return (
    <li>
      <Link
        href={`/admin/review/${item.id}`}
        className="flex min-h-11 items-center gap-3 rounded-control px-3 py-2 transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-medium text-text">
            {item.courseName ?? item.courseCode}
          </span>
          <span className="block truncate text-small text-text-muted">
            <span lang="en" className="font-latin tabular-nums">
              {item.courseCode}
            </span>{" "}
            · {formatCountBn(item.examYear)} · {messages.adminDashboard.uploader}:{" "}
            {item.uploaderName}
          </span>
        </span>
        <span className="shrink-0 text-small text-text-muted">
          {messages.adminDashboard.waiting}: {item.waitingLabel}
        </span>
      </Link>
    </li>
  );
}

function ActivityList({
  items,
}: {
  items: { id: string; actorName: string; action: string; entityType: string; timeLabel: string }[];
}) {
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
        <li key={item.id} className="flex items-center gap-3 px-3 py-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Clock3 aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-small font-medium text-text">
              {item.actorName}
            </span>
            <span className="block truncate text-caption text-text-muted">
              <span lang="en">{item.action}</span> · <span lang="en">{item.entityType}</span>
            </span>
          </span>
          <span className="shrink-0 text-caption text-text-muted">{item.timeLabel}</span>
        </li>
      ))}
    </ul>
  );
}

async function AdminDashboardBody() {
  const data = await getAdminDashboard();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>{messages.adminDashboard.reviewQueueTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.reviewQueue.length === 0 ? (
              <EmptyState
                icon={<Inbox aria-hidden="true" />}
                title={messages.adminDashboard.reviewQueueEmpty}
                description={messages.adminDashboard.reviewQueueEmptyHint}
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

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>{messages.adminDashboard.activityTitle}</CardTitle>
          </CardHeader>
          <CardContent>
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
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>{messages.adminDashboard.myDrafts}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.drafts.length === 0 ? (
              <EmptyState
                icon={<BookOpen aria-hidden="true" />}
                title={messages.adminDashboard.draftsEmpty}
                description={messages.adminDashboard.draftsEmptyHint}
              />
            ) : (
              <ul className="flex flex-col">
                {data.drafts.map((item) => (
                  <ReviewRow key={item.id} item={item} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>{messages.adminDashboard.returned}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.returned.length === 0 ? (
              <p className="px-3 py-4 text-small text-text-muted">
                {messages.adminDashboard.returnedEmpty}
              </p>
            ) : (
              <ul className="flex flex-col">
                {data.returned.map((item) => (
                  <ReviewRow key={item.id} item={item} />
                ))}
              </ul>
            )}
            <p className="px-3 pt-2 text-caption text-text-muted">
              {messages.adminDashboard.returnedHint}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{messages.adminDashboard.activityTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityList items={data.activity} />
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardContent className="flex flex-col gap-3 py-6">
            <span className="h-5 w-40 animate-pulse rounded-control bg-surface-2" />
            <span className="h-11 animate-pulse rounded-control bg-surface-2" />
            <span className="h-11 animate-pulse rounded-control bg-surface-2" />
            <span className="h-11 animate-pulse rounded-control bg-surface-2" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-4">
          <CardContent className="flex flex-col gap-3 py-6">
            <span className="h-5 w-32 animate-pulse rounded-control bg-surface-2" />
            <span className="h-11 animate-pulse rounded-control bg-surface-2" />
            <span className="h-11 animate-pulse rounded-control bg-surface-2" />
          </CardContent>
        </Card>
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

  return role === "super_admin" ? (
    <AdminDashboardBody />
  ) : (
    <ManagerDashboardBody userId={session.userId} />
  );
}

export function AdminDashboardContent() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardForSession />
    </Suspense>
  );
}
