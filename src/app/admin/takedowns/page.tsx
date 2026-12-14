import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TakedownsAdmin, TakedownsSkeleton } from "@/components/admin/takedowns-admin";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function TakedownsPageContent() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin/takedowns");
    }
    throw error;
  }

  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  return <TakedownsAdmin />;
}

export default function AdminTakedownsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-h2 font-bold text-text">{messages.adminTakedowns.title}</h2>
      <Suspense fallback={<TakedownsSkeleton />}>
        <TakedownsPageContent />
      </Suspense>
    </div>
  );
}
