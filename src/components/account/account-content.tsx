"use server";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AccountTabs } from "@/components/account/account-tabs";
import { LogoutButton } from "@/components/account/logout-button";
import { getSessionUser } from "@/server/services/auth-service";
import { getAccountProfile } from "@/server/services/account-service";
import { markRequestTime } from "@/lib/request-time";

export async function AccountContentWrapper() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;
  const user = await getSessionUser(token);
  if (!user) {
    redirect("/login?next=/account");
  }

  const profile = await getAccountProfile(token);

  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <AccountTabs profile={profile} />
      <div className="flex justify-end">
        <LogoutButton />
      </div>
    </main>
  );
}

export default async function AccountPageContent() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded" />
          <div className="h-8 bg-muted rounded" />
          <div className="h-8 bg-muted rounded" />
          <div className="h-8 bg-muted rounded" />
          <div className="h-12 bg-muted rounded" />
        </div>
      }
    >
      <AccountContentWrapper />
    </Suspense>
  );
}
