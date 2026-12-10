import type { ReactNode } from "react";
import Link from "next/link";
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
  const toneClass = {
    primary: "bg-primary-soft text-primary",
    warning: "bg-warning-soft text-warning",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-surface-2 text-text-muted",
  }[tone];

  const body = (
    <CardContent className="flex items-center gap-4 px-5 py-5">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full [&_svg]:size-6",
          toneClass,
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-small text-text-muted">{label}</span>
        <span className="block text-h2 font-bold text-text">{formatCountBn(value)}</span>
      </span>
    </CardContent>
  );

  if (href) {
    return (
      <Card interactive className="py-0">
        <Link
          href={href}
          className="block rounded-card focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {body}
        </Link>
      </Card>
    );
  }

  return <Card className="py-0">{body}</Card>;
}

export function StatCardSkeleton() {
  return (
    <Card className="py-0" aria-hidden="true">
      <CardContent className="flex items-center gap-4 px-5 py-5">
        <span className="size-12 shrink-0 animate-pulse rounded-full bg-surface-2" />
        <span className="flex flex-col gap-2">
          <span className="h-4 w-24 animate-pulse rounded-control bg-surface-2" />
          <span className="h-7 w-16 animate-pulse rounded-control bg-surface-2" />
        </span>
      </CardContent>
    </Card>
  );
}
