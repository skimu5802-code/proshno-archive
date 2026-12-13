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

function AccountSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="size-14 shrink-0 rounded-full bg-surface-2" />
        <div className="flex flex-col gap-2">
          <div className="h-7 w-40 rounded-control bg-surface-2" />
          <div className="h-4 w-56 rounded-control bg-surface-2" />
        </div>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        <div className="flex gap-2 lg:w-56 lg:shrink-0 lg:flex-col">
          <div className="h-11 w-24 rounded-control bg-surface-2" />
          <div className="h-11 w-24 rounded-control bg-surface-2" />
          <div className="h-11 w-24 rounded-control bg-surface-2" />
          <div className="h-11 w-24 rounded-control bg-surface-2" />
        </div>
        <div className="h-72 flex-1 rounded-card border border-border bg-surface-2" />
      </div>
    </div>
  );
}

export default async function AccountPageContent() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountContentWrapper />
    </Suspense>
  );
}
