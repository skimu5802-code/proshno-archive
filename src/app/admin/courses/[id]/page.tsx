import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CoursesAdmin, CoursesSkeleton } from "@/components/admin/courses-admin";
import { markRequestTime } from "@/lib/request-time";
import { UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };
export const instant = false;

async function CourseDetailPageContent({ id }: { id: string }) {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(`/login?next=/admin/courses/${id}`);
    }
    throw error;
  }

  return (
    <CoursesAdmin readOnly={session.user.role !== "super_admin"} mode="page" courseId={id} />
  );
}

export default async function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={<CoursesSkeleton />}>
        <CourseDetailPageContent id={id} />
      </Suspense>
    </div>
  );
}