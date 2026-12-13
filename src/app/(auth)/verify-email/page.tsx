import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; next?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-4">
          <div className="h-8 rounded-control bg-surface-2" />
          <div className="h-8 rounded-control bg-surface-2" />
          <div className="h-12 rounded-control bg-surface-2" />
        </div>
      }
    >
      <VerifyEmailPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmailPageContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; next?: string | string[] }>;
}) {
  markRequestTime();
  const params = await searchParams;
  const token = params.token;
  const next = safeNextPath(params.next);
  return (
    <AuthCard title={messages.form.verifyTitle}>
      <VerifyEmailForm token={typeof token === "string" ? token : null} next={next} />
    </AuthCard>
  );
}
