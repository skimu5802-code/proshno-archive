"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";

export default function RecentError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container-page flex flex-1 flex-col items-center gap-3 py-10 text-center">
      <h1 className="text-h1 font-bold text-text">{messages.recent.errorTitle}</h1>
      <p className="text-body text-text-muted">{messages.recent.errorBody}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={reset}>
          {messages.recent.retry}
        </Button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-control border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {messages.recent.home}
        </Link>
      </div>
    </main>
  );
}
