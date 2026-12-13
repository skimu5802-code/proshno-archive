import { ChevronLeft, ChevronRight } from "lucide-react";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const bn = new Intl.NumberFormat("bn-BD");

function pageWindow(current: number, total: number): number[] {
  const start = Math.max(1, Math.min(current - 2, total - 4));
  return Array.from({ length: Math.min(5, total) }, (_, i) => start + i);
}

const linkClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-border bg-bg px-3 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function Pagination({
  page,
  totalPages,
  buildHref,
  className,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = pageWindow(page, totalPages);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav aria-label={messages.pagination.label} className={cn("flex flex-col gap-3", className)}>
      {/* Small screens: compact ‹ ৩ / ১২ › + load more */}
      <div className="flex items-center justify-between gap-3 md:hidden">
        {hasPrev ? (
          <a
            href={buildHref(page - 1)}
            rel="prev"
            aria-label={messages.pagination.previous}
            className={linkClass}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </a>
        ) : (
          <span aria-hidden="true" className={cn(linkClass, "pointer-events-none opacity-40")} />
        )}
        <span className="text-small text-text-muted" aria-current="page">
          {bn.format(page)} {messages.pagination.of} {bn.format(totalPages)}
        </span>
        {hasNext ? (
          <a
            href={buildHref(page + 1)}
            rel="next"
            aria-label={messages.pagination.next}
            className={linkClass}
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </a>
        ) : (
          <span aria-hidden="true" className={cn(linkClass, "pointer-events-none opacity-40")} />
        )}
      </div>
      {hasNext ? (
        <a href={buildHref(page + 1)} rel="next" className={cn(linkClass, "w-full md:hidden")}>
          {messages.pagination.loadMore}
        </a>
      ) : null}

      {/* Medium and up: first, window of 5, last */}
      <div className="hidden items-center justify-center gap-2 md:flex">
        {hasPrev ? (
          <a href={buildHref(1)} aria-label={messages.pagination.first} className={linkClass}>
            {bn.format(1)}
          </a>
        ) : null}
        {pages.map((p) =>
          p === page ? (
            <span
              key={p}
              aria-current="page"
              className={cn(
                linkClass,
                "border-primary bg-primary text-primary-contrast hover:bg-primary",
              )}
            >
              {bn.format(p)}
            </span>
          ) : (
            <a key={p} href={buildHref(p)} className={linkClass}>
              {bn.format(p)}
            </a>
          ),
        )}
        {hasNext ? (
          <a
            href={buildHref(totalPages)}
            aria-label={messages.pagination.last}
            className={linkClass}
          >
            {bn.format(totalPages)}
          </a>
        ) : null}
      </div>
    </nav>
  );
}
