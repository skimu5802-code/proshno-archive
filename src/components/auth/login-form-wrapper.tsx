"use server";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/safe-redirect";
import { getSessionUser } from "@/server/services/auth-service";
import { isGoogleLoginEnabled } from "@/server/services/settings-service";
import { markRequestTime } from "@/lib/request-time";

export async function LoginFormWrapper({
  searchParams,
  admin = false,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
  admin?: boolean;
}) {
  markRequestTime();
  const session = (await cookies()).get("session")?.value;
  if (await getSessionUser(session)) {
    redirect("/account");
  }
  const next = safeNextPath((await searchParams).next);
  const googleEnabled = await isGoogleLoginEnabled();

  return <LoginForm next={next} googleEnabled={googleEnabled} admin={admin} />;
}

export default async function LoginPageContent({
  searchParams,
  admin = false,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
  admin?: boolean;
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
      <LoginFormWrapper searchParams={searchParams} admin={admin} />
    </Suspense>
  );
}
