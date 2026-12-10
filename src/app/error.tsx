"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container-page flex flex-1 flex-col items-center gap-3 py-10 text-center">
      <h1 className="text-h1 font-bold text-text">{messages.system.errorTitle}</h1>
      <p className="text-body text-text-muted">{messages.system.errorBody}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={reset}>
          {messages.system.retry}
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">{messages.system.home}</Link>
        </Button>
        <Link
          href="/contact"
          className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {messages.system.support}
        </Link>
      </div>
    </main>
  );
}
