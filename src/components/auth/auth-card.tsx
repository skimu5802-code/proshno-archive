import type { ReactNode } from "react";

export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <div className="mx-auto w-full max-w-md rounded-card border border-border bg-surface p-5">
        <h1 className="text-h1 font-bold">{title}</h1>
        {intro ? <p className="mt-2 text-body text-text-muted">{intro}</p> : null}
        <div className="mt-5 flex flex-col gap-4">{children}</div>
      </div>
    </main>
  );
}
