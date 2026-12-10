import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import SignupPageContent from "@/components/auth/signup-form-wrapper";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SignupPage() {
  markRequestTime();
  return (
    <AuthCard title={messages.nav.signup} intro={messages.form.signupIntro}>
      <SignupPageContent />
    </AuthCard>
  );
}
