import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/shared/search-field";
import { messages } from "@/lib/messages";
import { getPopularDepartments } from "@/server/services/public-department-service";

/**
 * Friendly 404 for department / program-year / course pages: search box +
 * popular department chips (UI_SCREENS A9). Server component; the popular
 * departments come from the cached public service.
 */
export async function NotFoundPanel({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  const departments = await getPopularDepartments(6);

  return (
    <main className="container-page flex flex-1 flex-col items-center gap-6 py-10 text-center">
      <p aria-hidden="true" className="text-display font-bold text-primary">
        {messages.system.notFoundCode}
      </p>
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-h1 font-bold text-text">{title}</h1>
        <p className="max-w-md text-body text-text-muted">{body}</p>
      </div>

      <div className="flex w-full max-w-xl flex-col gap-2 text-left">
        <p id="not-found-search-label" className="text-small font-medium text-text">
          {messages.system.notFoundSearchLabel}
        </p>
        <SearchField
          variant="header"
          popularDepartments={departments.map((department) => ({
            slug: department.slug,
            nameBn: department.nameBn,
          }))}
        />
        <p className="text-small text-text-muted">{messages.system.notFoundSearchHint}</p>
      </div>

      {departments.length > 0 ? (
        <nav
          aria-label={messages.system.popularDepartments}
          className="flex flex-col items-center gap-3"
        >
          <p className="text-small font-medium text-text-muted">
            {messages.system.popularDepartments}
          </p>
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
      ) : null}

      <Button asChild>
        <Link href="/">{messages.system.notFoundHome}</Link>
      </Button>
    </main>
  );
}
