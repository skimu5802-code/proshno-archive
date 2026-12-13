import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/shared/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { getPopularDepartments } from "@/server/services/public-department-service";

async function PopularDepartments() {
  markRequestTime();
  const departments = await getPopularDepartments(6);

  if (departments.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label={messages.system.popularDepartments}
      className="flex flex-col items-center gap-3"
    >
      <p className="text-small font-medium text-text-muted">{messages.system.popularDepartments}</p>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {departments.map((department) => (
          <li key={department.slug}>
            <Link
              href={`/department/${department.slug}`}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {department.nameBn}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PopularDepartmentsSkeleton() {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <Skeleton className="h-4 w-32" />
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-11 w-28 rounded-full" />
        ))}
      </div>
    </div>
  );
}

export default function NotFound() {
  return (
    <main className="container-page flex flex-1 flex-col items-center gap-6 py-10 text-center">
      <p aria-hidden="true" className="text-display font-bold text-primary">
        {messages.system.notFoundCode}
      </p>
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-h1 font-bold text-text">{messages.system.notFoundTitle}</h1>
        <p className="max-w-md text-body text-text-muted">{messages.system.notFoundBody}</p>
      </div>
      <div className="flex w-full max-w-xl flex-col gap-2 text-left">
        <p id="not-found-search-label" className="text-small font-medium text-text">
          {messages.system.notFoundSearchLabel}
        </p>
        <SearchField variant="header" />
        <p className="text-small text-text-muted">{messages.system.notFoundSearchHint}</p>
      </div>
      <Button asChild>
        <Link href="/">{messages.system.notFoundHome}</Link>
      </Button>
      <Suspense fallback={<PopularDepartmentsSkeleton />}>
        <PopularDepartments />
      </Suspense>
    </main>
  );
}
