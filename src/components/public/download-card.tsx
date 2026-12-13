"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import {
  DownloadButton,
  type DownloadButtonState,
  type DownloadFormat,
} from "@/components/public/download-button";
import { Meter } from "@/components/shared/meter";
import { Card, CardContent } from "@/components/ui/card";
import { formatNumberBn, formatTimeBn } from "@/lib/format";
import { messages } from "@/lib/messages";

export function DownloadCard({
  slug,
  state,
  pdfSizeBytes,
  otherFormats = [],
  price = 0,
  todayCount = 0,
  dailyLimit = null,
  resetAt = null,
  showMeter = false,
}: {
  slug: string;
  state: DownloadButtonState;
  pdfSizeBytes: string | null;
  otherFormats?: { format: DownloadFormat; sizeBytes: string | null }[];
  price?: number;
  todayCount?: number;
  dailyLimit?: number | null;
  resetAt?: string | null;
  showMeter?: boolean;
}) {
  const [count, setCount] = useState(todayCount);
  const [limit, setLimit] = useState(dailyLimit);

  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-3 px-5 py-5">
        <h2 className="text-h3 font-semibold text-text">
          {messages.questionPage.downloadCardTitle}
        </h2>

        <DownloadButton
          slug={slug}
          format="pdf"
          sizeBytes={pdfSizeBytes}
          state={state}
          price={price}
          resetAt={resetAt}
          showOtherFormats={otherFormats.length > 0}
          otherFormats={otherFormats}
          onDownloaded={(info) => {
            setCount((current) => current + 1);
            if (info.dailyLimit !== null) {
              setLimit(info.dailyLimit);
            }
          }}
        />

        {state === "limit" ? (
          <p className="text-center text-small text-text-muted">
            {messages.download.limitReached}
            {resetAt ? (
              <>
                {" · "}
                {messages.download.limitResetAt}{" "}
                <time dateTime={resetAt}>{formatTimeBn(new Date(resetAt))}</time>
              </>
            ) : null}
          </p>
        ) : null}

        {showMeter || state === "ready" || state === "done" ? (
          <Meter todayCount={count} dailyLimit={limit} />
        ) : null}

        {state !== "guest" && state !== "unverified" ? (
          <p className="flex items-start gap-1.5 text-caption text-text-muted">
            <Download aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{messages.download.watermarkNote}</span>
          </p>
        ) : null}

        {state === "guest" ? (
          <p className="text-caption text-text-muted">{messages.download.freeHint}</p>
        ) : null}

        <p className="sr-only" aria-live="polite">
          {formatNumberBn(count)} {messages.questionPage.todayLabel}
        </p>
      </CardContent>
    </Card>
  );
}

export function DownloadCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface px-5 py-5"
    >
      <div className="h-6 w-24 rounded-control bg-surface-2" />
      <div className="h-12 w-full rounded-control bg-surface-2" />
      <div className="h-4 w-32 rounded-control bg-surface-2" />
    </div>
  );
}
