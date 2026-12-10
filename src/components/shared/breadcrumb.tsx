import { ChevronRight } from "lucide-react";
import { messages } from "@/lib/messages";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  if (items.length === 0) {
    return null;
  }

  const lastIndex = items.length - 1;
  const parent = items.length > 1 ? items[lastIndex - 1] : undefined;

  return (
    <nav aria-label={messages.breadcrumb.label} className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-small">
        {/* Small screens: … › parent › current */}
        <li className="flex items-center gap-1 md:hidden">
          {items.length > 2 ? (
            <>
              <span className="text-text-muted" aria-hidden="true">
                …
              </span>
              <ChevronRight aria-hidden="true" className="size-4 text-text-muted" />
            </>
          ) : null}
          {parent?.href ? (
            <a
              href={parent.href}
              className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {parent.label}
            </a>
          ) : parent ? (
            <span className="text-text-muted">{parent.label}</span>
          ) : null}
          {parent ? (
            <ChevronRight aria-hidden="true" className="size-4 text-text-muted" />
          ) : null}
          <span aria-current="page" className="max-w-40 truncate font-medium text-text">
            {items[lastIndex].label}
          </span>
        </li>

        {/* Medium and up: full path */}
        {items.map((item, index) => {
          const isLast = index === lastIndex;
          return (
            <li key={index} className="hidden items-center gap-1 md:flex">
              {index > 0 ? (
                <ChevronRight aria-hidden="true" className="size-4 text-text-muted" />
              ) : null}
              {isLast ? (
                <span aria-current="page" className="font-medium text-text">
                  {item.label}
                </span>
              ) : item.href ? (
                <a
                  href={item.href}
                  className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {item.label}
                </a>
              ) : (
                <span className="text-text-muted">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
