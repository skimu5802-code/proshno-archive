import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary [&_svg]:size-8">
          {icon}
        </div>
      ) : null}
      <p className="text-h3 font-semibold text-text">{title}</p>
      {description ? <p className="text-small text-text-muted">{description}</p> : null}
      {action}
    </div>
  );
}
