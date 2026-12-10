"use server";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/account/logout-button";
import { messages } from "@/lib/messages";
import { getSessionUser } from "@/server/services/auth-service";
import { markRequestTime } from "@/lib/request-time";

export async function AccountContentWrapper() {
  markRequestTime();
  const user = await getSessionUser((await cookies()).get("session")?.value);
  if (!user) {
    redirect("/login?next=/account");
  }

  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <div className="mx-auto w-full max-w-md rounded-card border border-border bg-surface p-5">
        <h1 className="text-h1 font-bold">{messages.account.title}</h1>
        <p className="mt-2 text-body text-text-muted">
          {messages.account.welcome}, {user.name}
        </p>
        <dl className="mt-5 flex flex-col gap-4 text-body">
          <div>
            <dt className="text-small text-text-muted">{messages.form.name}</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt className="text-small text-text-muted">{messages.form.email}</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt className="text-small text-text-muted">{messages.account.verification}</dt>
            <dd className={user.emailVerifiedAt ? "text-success" : "text-warning"}>
              {user.emailVerifiedAt ? messages.account.verified : messages.account.unverified}
            </dd>
          </div>
          <div>
            <dt className="text-small text-text-muted">{messages.form.phone}</dt>
            <dd className="text-text-muted">
              {user.phone
                ? `${user.phone} — ${messages.account.phoneUnverified}`
                : messages.account.phoneMissing}
            </dd>
          </div>
        </dl>
        <div className="mt-6">
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}

export default async function AccountPageContent() {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-4"><div className="h-8 bg-muted rounded" /><div className="h-8 bg-muted rounded" /><div className="h-8 bg-muted rounded" /><div className="h-8 bg-muted rounded" /><div className="h-12 bg-muted rounded" /></div>}>
      <AccountContentWrapper />
    </Suspense>
  );
}