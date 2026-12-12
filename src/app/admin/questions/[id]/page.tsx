import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  QuestionDetailAdmin,
  QuestionDetailSkeleton,
} from "@/components/admin/question-detail-admin";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function QuestionDetailContent({ id }: { id: string }) {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(`/login?next=/admin/questions/${id}`);
    }
    throw error;
  }

  return <QuestionDetailAdmin id={id} isSuperAdmin={session.user.role === "super_admin"} />;
}

export default async function AdminQuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-h2 font-bold text-text">{messages.adminQuestions.drawerTitle}</h2>
      <Suspense fallback={<QuestionDetailSkeleton />}>
        <QuestionDetailContent id={id} />
      </Suspense>
    </section>
  );
}
