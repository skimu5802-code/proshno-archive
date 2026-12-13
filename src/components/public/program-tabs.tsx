import Link from "next/link";
import { messages } from "@/lib/messages";
import { departmentPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

export interface ProgramTabOption {
  slug: string;
  nameBn: string;
  nameEn: string;
}

/**
 * Program tabs on the department page. Real links with `?program=` so the
 * state is shareable/crawlable; the active tab is rendered as a non-link
 * span with `aria-current="page"`. Scrolls horizontally on small screens.
 */
export function ProgramTabs({
  departmentSlug,
  programs,
  activeSlug,
}: {
  departmentSlug: string;
  programs: ProgramTabOption[];
  activeSlug: string | null;
}) {
  if (programs.length === 0) {
    return null;
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <nav
        aria-label={messages.departmentPage.programsLabel}
        className="flex w-max min-w-full items-end gap-1 border-b border-border"
      >
        {programs.map((program) => {
          const isActive = program.slug === activeSlug;
          const classes = cn(
            "inline-flex min-h-11 shrink-0 items-center border-b-2 px-4 text-small font-medium transition-colors",
            isActive
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          );
          return isActive ? (
            <span key={program.slug} aria-current="page" className={classes}>
              {program.nameBn}
            </span>
          ) : (
            <Link
              key={program.slug}
              href={departmentPath(departmentSlug, program.slug)}
              className={classes}
            >
              {program.nameBn}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
