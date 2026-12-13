import { cn } from "@/lib/utils";

/** Faculty tint index: faculty.sort_order % 6, no faculty -> 6 (UI_PLAN §4.4). */
export function tintIndexForFaculty(sortOrder: number | null | undefined): number {
  if (sortOrder === null || sortOrder === undefined) {
    return 6;
  }
  const mod = ((sortOrder % 6) + 6) % 6;
  return mod === 0 ? 6 : mod;
}

export function monogramFor(nameBn: string, code: string): string {
  const letters = nameBn.replace(/[^\p{L}\p{N}]/gu, "");
  if (letters.length >= 2) {
    return letters.slice(0, 2);
  }
  return code.slice(0, 2).toUpperCase();
}

export function DepartmentMonogram({
  nameBn,
  code,
  facultySortOrder,
  size = "md",
  className,
}: {
  nameBn: string;
  code: string;
  facultySortOrder?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const tint = tintIndexForFaculty(facultySortOrder);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-control font-bold",
        size === "sm"
          ? "size-9 text-small"
          : size === "lg"
            ? "size-16 text-h2"
            : "size-12 text-body",
        className,
      )}
      style={{
        background: `var(--tint-${tint}-bg)`,
        color: `var(--tint-${tint}-fg)`,
      }}
    >
      {monogramFor(nameBn, code)}
    </span>
  );
}
