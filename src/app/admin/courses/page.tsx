import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CoursesAdmin, CoursesSkeleton } from "@/components/admin/courses-admin";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function CoursesPageContent() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin/courses");
    }
    throw error;
  }

  return <CoursesAdmin readOnly={session.user.role !== "super_admin"} />;
}

export default function AdminCoursesPage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-h2 font-bold text-text">{messages.adminCourses.title}</h2>
      <Suspense fallback={<CoursesSkeleton />}>
        <CoursesPageContent />
      </Suspense>
    </div>
  );
}
