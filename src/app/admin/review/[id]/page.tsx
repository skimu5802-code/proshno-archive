import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ReviewScreenAdmin, ReviewScreenSkeleton } from "@/components/admin/review-admin";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export default async function AdminReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  markRequestTime();
  const { id } = await params;
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(`/login?next=/admin/review/${id}`);
    }
    throw error;
  }

  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-h2 font-semibold text-text">{messages.adminReview.title}</h2>
      <Suspense fallback={<ReviewScreenSkeleton />}>
        <ReviewScreenAdmin id={id} />
      </Suspense>
    </section>
  );
}
