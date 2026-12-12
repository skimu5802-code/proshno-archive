import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { QuestionsAdmin, QuestionsSkeleton } from "@/components/admin/questions-admin";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function QuestionsPageContent() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin/questions");
    }
    throw error;
  }

  return <QuestionsAdmin isSuperAdmin={session.user.role === "super_admin"} />;
}

export default function AdminQuestionsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-h2 font-bold text-text">{messages.adminQuestions.title}</h2>
      <Suspense fallback={<QuestionsSkeleton />}>
        <QuestionsPageContent />
      </Suspense>
    </div>
  );
}
