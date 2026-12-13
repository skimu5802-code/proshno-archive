"use server";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { messages } from "@/lib/messages";
import { requireAdminSession } from "@/server/services/auth-service";
import { markRequestTime } from "@/lib/request-time";

export async function AdminContentWrapper() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;
  let email: string;
  try {
    const admin = await requireAdminSession(token);
    email = admin.user.email;
  } catch {
    redirect("/login");
  }

  return (
    <main className="min-h-dvh bg-[var(--surface)] p-4 text-[var(--text)]">
      <h1 className="text-2xl font-bold">{messages.admin.title}</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">{messages.admin.welcome}</p>
      <p className="mt-1 text-sm">{email}</p>
    </main>
  );
}

export default async function AdminPageContent() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded" />
          <div className="h-6 bg-muted rounded" />
          <div className="h-6 bg-muted rounded" />
        </div>
      }
    >
      <AdminContentWrapper />
    </Suspense>
  );
}
