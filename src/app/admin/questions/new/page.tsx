import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UploadStepper, UploadStepperSkeleton } from "@/components/admin/upload-stepper";
import { markRequestTime } from "@/lib/request-time";
import { UnauthorizedError } from "@/server/errors/app-error";
import { requireAdminAreaSession } from "@/server/services/auth-service";

export const metadata = { robots: { index: false, follow: false } };

async function UploadPageContent() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin/questions/new?focus=1");
    }
    throw error;
  }

  return <UploadStepper isSuperAdmin={session.user.role === "super_admin"} />;
}

export default function AdminNewQuestionPage() {
  return (
    <Suspense fallback={<UploadStepperSkeleton />}>
      <UploadPageContent />
    </Suspense>
  );
}
