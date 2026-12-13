"use server";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { getSessionUser } from "@/server/services/auth-service";
import { isGoogleLoginEnabled } from "@/server/services/settings-service";
import { markRequestTime } from "@/lib/request-time";

export async function SignupFormWrapper() {
  markRequestTime();
  const session = (await cookies()).get("session")?.value;
  if (await getSessionUser(session)) {
    redirect("/account");
  }
  const googleEnabled = await isGoogleLoginEnabled();

  return <SignupForm googleEnabled={googleEnabled} />;
}

export default async function SignupPageContent() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-4">
          <div className="h-8 rounded-control bg-surface-2" />
          <div className="h-8 rounded-control bg-surface-2" />
          <div className="h-8 rounded-control bg-surface-2" />
          <div className="h-12 rounded-control bg-surface-2" />
        </div>
      }
    >
      <SignupFormWrapper />
    </Suspense>
  );
}
