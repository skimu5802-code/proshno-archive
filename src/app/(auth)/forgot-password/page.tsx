import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ForgotPasswordPage() {
  markRequestTime();
  return (
    <AuthCard title={messages.form.forgotTitle} intro={messages.form.checkInbox}>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
