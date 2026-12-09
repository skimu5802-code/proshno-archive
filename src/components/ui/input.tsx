import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentPropsWithRef<"input">) {
  return (
    <input
      className={cn(
        "min-h-12 w-full rounded-control border border-border bg-bg px-4 text-body text-text placeholder:text-text-muted",
        className,
      )}
      {...props}
    />
  );
}
