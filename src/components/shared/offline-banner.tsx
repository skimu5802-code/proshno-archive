"use client";

import { useOffline } from "next/offline";
import { WifiOff } from "lucide-react";
import { messages } from "@/lib/messages";

export function OfflineBanner() {
  const isOffline = useOffline();

  if (!isOffline) {
    return null;
  }

  return (
    <div
      role="status"
      className="border-b border-warning/30 bg-warning-soft px-4 py-2 text-center text-small text-warning"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff aria-hidden="true" className="size-4 shrink-0" />
        <span>
          <strong className="font-semibold">{messages.system.offlineTitle}।</strong>{" "}
          {messages.system.offlineBody}
        </span>
      </span>
    </div>
  );
}
