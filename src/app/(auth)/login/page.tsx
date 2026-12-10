import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import LoginPageContent from "@/components/auth/login-form-wrapper";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  markRequestTime();
  return (
    <AuthCard title={messages.nav.login} intro={messages.form.loginIntro}>
      <LoginPageContent searchParams={searchParams} />
    </AuthCard>
  );
}
