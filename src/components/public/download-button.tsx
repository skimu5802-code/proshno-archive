"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { formatBytes, formatTimeBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { downloadFilePath, loginPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type DownloadButtonState =
  "guest" | "unverified" | "ready" | "pending" | "done" | "limit" | "error";

export type DownloadFormat = "pdf" | "docx" | "md";

const LABELS: Record<DownloadFormat, string> = {
  pdf: messages.format.pdf,
  docx: messages.format.docx,
  md: messages.format.md,
};

interface DownloadResponse {
  url?: string;
  expiresInSeconds?: number;
  error?: { code?: string; message?: string };
  message?: string;
}

export function DownloadButton({
  slug,
  format = "pdf",
  sizeBytes,
  state,
  price = 0,
  resetAt,
  className,
  onDownloaded,
  showOtherFormats = false,
  otherFormats = [],
}: {
  slug: string;
  format?: DownloadFormat;
  sizeBytes?: string | null;
  state?: DownloadButtonState;
  price?: number;
  resetAt?: string | null;
  className?: string;
  onDownloaded?: (info: { todayCount: number; dailyLimit: number | null }) => void;
  showOtherFormats?: boolean;
  otherFormats?: { format: DownloadFormat; sizeBytes: string | null }[];
}) {
  const [phase, setPhase] = useState<DownloadButtonState>(state ?? "guest");
  const [resendSent, setResendSent] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (phase !== "pending") {
      return;
    }
    const timer = setTimeout(() => {
      setPhase("error");
    }, 60_000);
    timerRef.current = timer;
    return () => clearTimeout(timer);
  }, [phase]);

  const size = sizeBytes ? formatBytes(BigInt(sizeBytes)) : null;
  const isPaid = price > 0;

  async function requestDownload(targetFormat: DownloadFormat) {
    setPhase("pending");
    try {
      const response = await fetch(`/api/v1/questions/${encodeURIComponent(slug)}/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format: targetFormat }),
      });
      const payload = (await response.json()) as DownloadResponse;
      if (!response.ok || !payload.url) {
        const code = payload.error?.code ?? "";
        if (response.status === 429) {
          setPhase("limit");
        } else if (code === "UNAUTHORIZED" || response.status === 401) {
          setPhase("guest");
        } else if (response.status === 403) {
          setPhase("unverified");
        } else {
          setPhase("error");
        }
        return;
      }
      const token = payload.url.split("/").pop() ?? "";
      window.location.assign(downloadFilePath(token));
      setPhase("done");
      toast.success(messages.download.done);
      onDownloaded?.({ todayCount: 0, dailyLimit: null });
    } catch {
      setPhase("error");
    } finally {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    }
  }

  async function resendVerification() {
    try {
      await fetch("/api/v1/auth/resend-verification", { method: "POST" });
      setResendSent(true);
      toast.success(messages.download.resendSent);
    } catch {
      toast.error(messages.download.error);
    }
  }

  const primaryAction = (
    <>
      {phase === "guest" ? (
        <Link
          href={loginPath(`/question/${slug}`)}
          className={cn(
            buttonVariants({ variant: "primary", size: "lg" }),
            "relative z-10 w-full",
            className,
          )}
        >
          <Download aria-hidden="true" />
          {isPaid ? `৳${price} ${messages.download.guest}` : messages.download.guest}
          {size ? (
            <span lang="en" className="font-latin tabular-nums">
              ({size})
            </span>
          ) : null}
        </Link>
      ) : phase === "unverified" ? (
        <div className="flex w-full flex-col gap-2">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled
            className={cn("relative z-10 w-full", className)}
          >
            <Download aria-hidden="true" />
            {messages.download.unverified}
          </Button>
          <Button
            type="button"
            variant="link"
            size="md"
            onClick={resendVerification}
            className="relative z-10 w-full"
          >
            {resendSent ? messages.download.resendSent : messages.download.resend}
          </Button>
        </div>
      ) : phase === "limit" ? (
        <div className="flex w-full flex-col gap-1">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled
            className={cn("relative z-10 w-full", className)}
          >
            {messages.download.limitReached}
          </Button>
          {resetAt ? (
            <p className="text-center text-caption text-text-muted">
              {messages.download.limitResetAt}{" "}
              <time dateTime={resetAt}>{formatTimeBn(new Date(resetAt))}</time>
            </p>
          ) : null}
        </div>
      ) : phase === "error" ? (
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => void requestDownload(format)}
          className={cn("relative z-10 w-full", className)}
        >
          <Download aria-hidden="true" />
          {messages.download.retry}
        </Button>
      ) : phase === "pending" ? (
        <Button
          type="button"
          variant="primary"
          size="lg"
          loading
          disabled
          className={cn("relative z-10 w-full overflow-hidden", className)}
        >
          <span
            className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-primary-contrast/40"
            aria-hidden="true"
          />
          {messages.download.pending}
        </Button>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={() => void requestDownload(format)}
          className={cn("relative z-10 w-full", className)}
        >
          <Download aria-hidden="true" />
          {phase === "done"
            ? messages.download.again
            : isPaid
              ? `৳${price} ${messages.download.ready}`
              : messages.download.ready}
          {size ? (
            <span lang="en" className="font-latin tabular-nums">
              ({size})
            </span>
          ) : null}
        </Button>
      )}
    </>
  );

  if (!showOtherFormats || otherFormats.length === 0) {
    return primaryAction;
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {primaryAction}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <Button type="button" variant="secondary" size="md" className="relative z-10 w-full">
            <FileText aria-hidden="true" />
            {messages.download.otherFormats}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>{messages.download.otherFormats}</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-4 pb-4">
            {otherFormats.map((entry) => (
              <Button
                key={entry.format}
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => {
                  setSheetOpen(false);
                  void requestDownload(entry.format);
                }}
                className="w-full justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText aria-hidden="true" />
                  {LABELS[entry.format]}
                </span>
                {entry.sizeBytes ? (
                  <span lang="en" className="font-latin tabular-nums">
                    {formatBytes(BigInt(entry.sizeBytes))}
                  </span>
                ) : null}
              </Button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
