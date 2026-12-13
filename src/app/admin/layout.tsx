import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import * as dashboardRepo from "@/server/repositories/dashboard-repository";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin");
    }
    if (error instanceof ForbiddenError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-surface p-4">
          <div className="w-full max-w-md rounded-card border border-border bg-bg p-6 text-center">
            <h1 className="text-h2 font-bold text-text">{messages.adminCommon.forbiddenTitle}</h1>
            <p className="mt-2 text-small text-text-muted">{messages.adminCommon.forbiddenBody}</p>
            <Link
              href="/"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-body font-medium text-primary-contrast focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {messages.adminCommon.forbiddenHome}
            </Link>
          </div>
        </main>
      );
    }
    throw error;
  }

  const role = session.user.role;
  if (role !== "super_admin" && role !== "content_manager") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface p-4">
        <div className="w-full max-w-md rounded-card border border-border bg-bg p-6 text-center">
          <h1 className="text-h2 font-bold text-text">{messages.adminCommon.forbiddenTitle}</h1>
          <p className="mt-2 text-small text-text-muted">{messages.adminCommon.forbiddenBody}</p>
        </div>
      </main>
    );
  }

  const reviewCount =
    role === "super_admin" ? await dashboardRepo.countQuestionsInReview() : undefined;

  return (
    <AdminShell
      user={{ name: session.user.name, email: session.user.email, role }}
      reviewCount={reviewCount}
      title={messages.adminDashboard.title}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface p-4">
          <p className="text-small text-text-muted">{messages.adminCommon.loading}</p>
        </div>
      }
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}
