import type { Metadata } from "next";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import LoginPageContent from "@/components/auth/login-form-wrapper";
import { Badge } from "@/components/ui/badge";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  markRequestTime();
  return (
    <AuthCard title={messages.nav.login} intro={messages.form.loginIntro}>
      <p className="flex items-center gap-2">
        <Badge variant="warning">
          <Lock aria-hidden="true" />
          {messages.adminSettings.twoFactorRequiredOn}
        </Badge>
      </p>
      <Suspense
        fallback={
          <div className="animate-pulse space-y-4" aria-hidden="true">
            <div className="h-12 rounded-control bg-surface-2" />
            <div className="h-12 rounded-control bg-surface-2" />
            <div className="h-12 rounded-control bg-surface-2" />
          </div>
        }
      >
        <LoginPageContent searchParams={searchParams} admin />
      </Suspense>
    </AuthCard>
  );
}
