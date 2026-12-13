"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";

export default function DepartmentError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container-page flex flex-1 flex-col items-center gap-3 py-10 text-center">
      <h1 className="text-h1 font-bold text-text">{messages.departmentPage.errorTitle}</h1>
      <p className="text-body text-text-muted">{messages.departmentPage.errorBody}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={reset}>
          {messages.departmentPage.retry}
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">{messages.departmentPage.home}</Link>
        </Button>
      </div>
    </main>
  );
}
