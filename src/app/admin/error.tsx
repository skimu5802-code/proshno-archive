"use client";

import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-border bg-bg px-6 py-10 text-center">
      <h2 className="text-h3 font-semibold text-text">{messages.adminCommon.errorTitle}</h2>
      <p className="text-small text-text-muted">{messages.adminCommon.errorBody}</p>
      <Button type="button" onClick={reset}>
        {messages.adminCommon.retry}
      </Button>
    </div>
  );
}
