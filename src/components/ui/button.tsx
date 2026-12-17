import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control text-body font-medium whitespace-nowrap transition-[opacity,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-soft)] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-danger/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-contrast shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:opacity-90 active:shadow-[inset_0_2px_0_rgba(0,0,0,0.15)]",
        secondary: "border border-border bg-bg text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] hover:bg-surface",
        ghost: "text-text hover:bg-surface",
        destructive: "bg-danger text-bg shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:opacity-90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        lg: "h-12 px-6 has-[>svg]:px-4",
        md: "h-10 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 px-3 max-md:min-h-11 max-md:py-2 has-[>svg]:px-2.5",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "lg",
    },
  },
);

function Button({
  className,
  variant = "primary",
  size = "lg",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading && !asChild ? (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          <span className="invisible absolute" aria-hidden="true">
            {children}
          </span>
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
