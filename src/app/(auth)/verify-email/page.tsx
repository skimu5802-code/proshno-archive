import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-4"><div className="h-8 bg-muted rounded" /><div className="h-8 bg-muted rounded" /><div className="h-12 bg-muted rounded" /></div>}>
      <VerifyEmailPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmailPageContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  markRequestTime();
  const token = (await searchParams).token;
  return (
    <AuthCard title={messages.form.verifyTitle}>
      <VerifyEmailForm token={typeof token === "string" ? token : null} />
    </AuthCard>
  );
}
