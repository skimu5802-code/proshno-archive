import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const bn = new Intl.NumberFormat("bn-BD");

export function formatCountBn(value: number): string {
  return bn.format(value);
}

export function StatCard({
  label,
  value,
  icon,
  tone = "primary",
  href,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone?: "primary" | "warning" | "success" | "danger" | "neutral";
  href?: string;
}) {
  const toneClasses = {
    primary: "bg-primary-soft text-primary",
    warning: "bg-warning-soft text-warning",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-surface-2 text-text-muted",
  }[tone];

  const body = (
    <CardContent className="flex min-h-28 flex-col justify-between gap-3 p-3 md:p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-small leading-5 font-medium text-text-muted">{label}</span>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full [&_svg]:size-4",
            toneClasses,
          )}
        >
          {icon}
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="text-h1 leading-none font-bold text-text tabular-nums">
          {formatCountBn(value)}
        </span>
        {href ? (
          <ArrowRight
            aria-hidden="true"
            className="mb-1 size-4 shrink-0 text-text-muted transition-colors group-hover:text-primary"
          />
        ) : null}
      </div>
    </CardContent>
  );

  if (href) {
    return (
      <Card interactive className="overflow-hidden py-0">
        <Link
          href={href}
          className="group block rounded-card focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {body}
        </Link>
      </Card>
    );
  }

  return <Card className="overflow-hidden py-0">{body}</Card>;
}

export function StatCardSkeleton() {
  return (
    <Card className="py-0" aria-hidden="true">
      <CardContent className="flex min-h-28 items-center justify-between gap-3 p-3 md:p-4">
        <span className="flex flex-col gap-2">
          <span className="h-4 w-24 animate-pulse rounded-control bg-surface-2" />
          <span className="h-7 w-16 animate-pulse rounded-control bg-surface-2" />
        </span>
        <span className="size-10 animate-pulse rounded-control bg-surface-2" />
      </CardContent>
    </Card>
  );
}
