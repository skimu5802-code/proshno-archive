import type { ComponentProps } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { messages } from "@/lib/messages";
import { loginPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type DownloadButtonState =
  | "guest"
  | "unverified"
  | "ready"
  | "pending"
  | "done"
  | "limit"
  | "error";

/**
 * Compact download action for question rows (B2 placeholder states; the real
 * single-use-URL flow lands in B3). Guest clicks go to
 * `/login?next=<question page>` and return after login (UI_PLAN §6.2).
 * The button is always its own target — the row uses a stretched link.
 */
export function DownloadButton({
  state,
  slug,
  sizeBytes,
  className,
  ...props
}: {
  state?: DownloadButtonState;
  slug: string;
  sizeBytes?: string | null;
  className?: string;
} & Omit<ComponentProps<typeof Button>, "state" | "slug" | "sizeBytes" | "asChild">) {
  const resolvedState: DownloadButtonState = state ?? "guest";
  const size = sizeBytes ? formatBytes(BigInt(sizeBytes)) : null;

  if (resolvedState === "guest") {
    return (
      <Link
        href={loginPath(`/question/${slug}`)}
        className={cn(buttonVariants({ variant: "primary", size: "md" }), "relative z-10", className)}
      >
        <Download aria-hidden="true" />
        {messages.download.guest}
        {size ? <span lang="en" className="font-latin tabular-nums">({size})</span> : null}
      </Link>
    );
  }

  if (resolvedState === "unverified") {
    return (
      <Button
        type="button"
        variant="secondary"
        size="md"
        disabled
        className={cn("relative z-10", className)}
        {...props}
      >
        <Download aria-hidden="true" />
        {messages.download.unverified}
      </Button>
    );
  }

  if (resolvedState === "pending") {
    return (
      <Button
        type="button"
        variant="primary"
        size="md"
        loading
        disabled
        className={cn("relative z-10", className)}
        {...props}
      >
        {messages.download.pending}
      </Button>
    );
  }

  if (resolvedState === "done") {
    return (
      <Button
        type="button"
        variant="primary"
        size="md"
        className={cn("relative z-10", className)}
        {...props}
      >
        <Download aria-hidden="true" />
        {messages.download.done}
      </Button>
    );
  }

  if (resolvedState === "limit") {
    return (
      <Button
        type="button"
        variant="secondary"
        size="md"
        disabled
        className={cn("relative z-10", className)}
        {...props}
      >
        {messages.download.limitReached}
      </Button>
    );
  }

  if (resolvedState === "error") {
    return (
      <Button
        type="button"
        variant="secondary"
        size="md"
        className={cn("relative z-10", className)}
        {...props}
      >
        <Download aria-hidden="true" />
        {messages.download.error}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="primary"
      size="md"
      className={cn("relative z-10", className)}
      {...props}
    >
      <Download aria-hidden="true" />
      {messages.download.ready}
      {size ? <span lang="en" className="font-latin tabular-nums">({size})</span> : null}
    </Button>
  );
}
