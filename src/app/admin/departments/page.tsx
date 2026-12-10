import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DepartmentsAdmin, DepartmentsSkeleton } from "@/components/admin/departments-admin";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function DepartmentsPageContent() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin/departments");
    }
    throw error;
  }

  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  return <DepartmentsAdmin />;
}

export default function AdminDepartmentsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-h2 font-bold text-text">{messages.adminDepartments.title}</h2>
      <Suspense fallback={<DepartmentsSkeleton />}>
        <DepartmentsPageContent />
      </Suspense>
    </div>
  );
}
