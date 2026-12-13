import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Inbox, SlidersHorizontal, X } from "lucide-react";
import { QuestionCard, QuestionCardSkeleton } from "@/components/public/question-card";
import { SearchFilters } from "@/components/public/search-filters";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { formatNumberBn, formatOrdinalBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { coursePath, searchPath } from "@/lib/routes";
import { getEnv } from "@/server/env";
import { getSearchPage, type SearchPageResult } from "@/server/services/search-service";
import { firstParam, type RawSearchParams } from "@/server/validators/public-catalog";
import { cn } from "@/lib/utils";

type PageSearchParams = Promise<RawSearchParams>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: PageSearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  const q = firstParam(params.q);
  const siteUrl = getEnv().APP_URL;
  const canonical = `${siteUrl}/search`;
  const title = messages.searchPage.title;
  const description = messages.searchPage.metaDescription;
  return {
    title,
    description,
    alternates: { canonical },
    robots: q ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

async function SearchContent({ searchParams }: { searchParams: PageSearchParams }) {
  markRequestTime();
  const params = await searchParams;
  const result: SearchPageResult = await getSearchPage({
    q: firstParam(params.q),
    dept: firstParam(params.dept),
    program: firstParam(params.program),
    year: firstParam(params.year),
    exam: firstParam(params.exam),
    format: firstParam(params.format),
    sort: firstParam(params.sort),
    page: firstParam(params.page),
  });

  const { query } = result;
  const hasQuery = Boolean(query.q?.trim());
  const activeFilterCount =
    (result.activeDepartment ? 1 : 0) +
    (result.activeProgram ? 1 : 0) +
    (query.year !== undefined ? 1 : 0) +
    (query.exam !== undefined ? 1 : 0);

  const filters = (
    <SearchFilters
      query={{
        q: query.q,
        dept: result.activeDepartment?.slug,
        program: result.activeProgram?.slug,
        year: query.year,
        exam: query.exam,
        format: query.format,
        sort: query.sort,
        page: query.page,
      }}
      departments={result.departments}
      programs={result.programs}
      examYears={result.examYears}
      activeDepartmentSlug={result.activeDepartment?.slug ?? null}
      activeProgramSlug={result.activeProgram?.slug ?? null}
    />
  );

  const filterHref = (patch: Parameters<typeof searchPath>[0]) =>
    searchPath({
      q: query.q,
      dept: result.activeDepartment?.slug,
      program: result.activeProgram?.slug,
      year: query.year,
      exam: query.exam,
      format: query.format,
      sort: query.sort,
      ...patch,
      page: undefined,
    });

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-h1 font-bold text-text">{messages.searchPage.title}</h1>
        {hasQuery ? (
          <p className="text-body text-text-muted" aria-live="polite">
            “{query.q}” — {formatNumberBn(result.total)} {messages.searchPage.resultsCount}
          </p>
        ) : (
          <p className="text-body text-text-muted">{messages.searchPage.noQueryHint}</p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block" aria-label={messages.searchPage.filtersTitle}>
          <div className="sticky top-24">{filters}</div>
        </aside>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-3">
            <form
              method="get"
              action="/search"
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              {result.activeDepartment ? (
                <input type="hidden" name="dept" value={result.activeDepartment.slug} />
              ) : null}
              {result.activeProgram ? (
                <input type="hidden" name="program" value={result.activeProgram.slug} />
              ) : null}
              {query.year !== undefined ? (
                <input type="hidden" name="year" value={query.year} />
              ) : null}
              {query.exam !== undefined ? (
                <input type="hidden" name="exam" value={query.exam} />
              ) : null}
              {query.format !== "pdf" ? (
                <input type="hidden" name="format" value={query.format} />
              ) : null}
              {query.sort !== "relevance" ? (
                <input type="hidden" name="sort" value={query.sort} />
              ) : null}
              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="search-page-q">{messages.searchPage.searchLabel}</Label>
                <Input
                  id="search-page-q"
                  name="q"
                  type="search"
                  autoComplete="off"
                  defaultValue={query.q ?? ""}
                  placeholder={messages.searchPage.searchPlaceholder}
                />
              </div>
              <Button type="submit" variant="secondary">
                {messages.searchPage.searchButton}
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2 lg:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button type="button" variant="secondary" size="md">
                    <SlidersHorizontal aria-hidden="true" />
                    {messages.searchPage.filterButton}
                    {activeFilterCount > 0 ? ` (${formatNumberBn(activeFilterCount)})` : ""}
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom">
                  <SheetHeader>
                    <SheetTitle>{messages.searchPage.filtersTitle}</SheetTitle>
                  </SheetHeader>
                  <div className="overflow-y-auto px-4 pb-4">{filters}</div>
                </SheetContent>
              </Sheet>

              <nav aria-label={messages.searchPage.sortLabel} className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "relevance", label: messages.searchPage.sortRelevance },
                    { value: "new", label: messages.searchPage.sortNew },
                    { value: "downloads", label: messages.searchPage.sortDownloads },
                  ] as const
                ).map((option) => {
                  const isActive = query.sort === option.value;
                  return (
                    <Link
                      key={option.value}
                      href={filterHref({ sort: option.value })}
                      aria-current={isActive ? "page" : undefined}
                      aria-pressed={isActive}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-full border px-3 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                        isActive
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-border bg-bg text-text hover:bg-surface",
                      )}
                    >
                      {option.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div
              className="hidden flex-wrap items-center gap-2 lg:flex"
              role="group"
              aria-label={messages.searchPage.sortLabel}
            >
              {(
                [
                  { value: "relevance", label: messages.searchPage.sortRelevance },
                  { value: "new", label: messages.searchPage.sortNew },
                  { value: "downloads", label: messages.searchPage.sortDownloads },
                ] as const
              ).map((option) => {
                const isActive = query.sort === option.value;
                return (
                  <Link
                    key={option.value}
                    href={filterHref({ sort: option.value })}
                    aria-current={isActive ? "page" : undefined}
                    aria-pressed={isActive}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full border px-3 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                      isActive
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-bg text-text hover:bg-surface",
                    )}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {activeFilterCount > 0 ? (
            <div
              className="flex flex-wrap items-center gap-2"
              aria-label={messages.searchPage.activeFilters}
            >
              {result.activeDepartment ? (
                <Link
                  href={filterHref({ dept: undefined })}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary bg-primary-soft px-3 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {messages.searchPage.departmentLabel}: {result.activeDepartment.nameBn}
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">{messages.searchPage.removeFilter}</span>
                </Link>
              ) : null}
              {result.activeProgram ? (
                <Link
                  href={filterHref({ program: undefined })}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary bg-primary-soft px-3 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {messages.searchPage.programLabel}: {result.activeProgram.nameBn}
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">{messages.searchPage.removeFilter}</span>
                </Link>
              ) : null}
              {query.year !== undefined ? (
                <Link
                  href={filterHref({ year: undefined })}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary bg-primary-soft px-3 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {messages.searchPage.yearLabel}: {formatOrdinalBn(query.year)}
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">{messages.searchPage.removeFilter}</span>
                </Link>
              ) : null}
              {query.exam !== undefined ? (
                <Link
                  href={filterHref({ exam: undefined })}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary bg-primary-soft px-3 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {messages.searchPage.examLabel}:{" "}
                  <span lang="en" className="font-latin tabular-nums">
                    {query.exam}
                  </span>
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">{messages.searchPage.removeFilter}</span>
                </Link>
              ) : null}
              <Link
                href={searchPath({ q: query.q })}
                className={cn(buttonVariants({ variant: "link", size: "md" }), "min-h-11")}
              >
                {messages.searchPage.clearFilters}
              </Link>
            </div>
          ) : null}

          {result.exactCourse ? (
            <section aria-labelledby="search-exact-course" className="flex flex-col gap-3">
              <h2 id="search-exact-course" className="text-h2 font-bold text-text">
                {messages.searchPage.exactCourseTitle}
              </h2>
              <Card interactive className="relative py-0">
                <CardContent className="flex flex-col gap-2 px-5 py-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">
                      <span lang="en" className="font-latin tabular-nums">
                        {result.exactCourse.code}
                      </span>
                    </Badge>
                    {result.exactCourse.credit ? (
                      <Badge variant="neutral">
                        {result.exactCourse.credit} {messages.coursePage.creditLabel}
                      </Badge>
                    ) : null}
                  </div>
                  <h3 className="text-h3 font-semibold text-text">
                    <Link
                      href={coursePath(result.exactCourse.code)}
                      className="rounded-control transition-colors after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      {result.exactCourse.nameBn ??
                        result.exactCourse.nameEn ??
                        result.exactCourse.code}
                    </Link>
                  </h3>
                  {result.exactCourse.nameBn && result.exactCourse.nameEn ? (
                    <p lang="en" className="font-latin text-small text-text-muted">
                      {result.exactCourse.nameEn}
                    </p>
                  ) : null}
                  <p className="text-small text-text-muted">
                    {formatNumberBn(result.exactCourse.questionCount)}{" "}
                    {messages.searchPage.questionsCount}
                    {result.exactCourse.latestExamYear ? (
                      <>
                        {" · "}
                        {messages.searchPage.latestYearPrefix}{" "}
                        <span lang="en" className="font-latin tabular-nums">
                          {result.exactCourse.latestExamYear}
                        </span>
                      </>
                    ) : null}
                  </p>
                </CardContent>
              </Card>
            </section>
          ) : null}

          {!hasQuery && result.items.length === 0 ? (
            <EmptyState
              icon={<Inbox aria-hidden="true" />}
              title={messages.searchPage.noQueryTitle}
              description={messages.searchPage.noQueryHint}
            />
          ) : result.items.length === 0 ? (
            <EmptyState
              icon={<Inbox aria-hidden="true" />}
              title={messages.searchPage.emptyTitle}
              description={messages.searchPage.emptyHint}
              action={
                <div className="flex flex-col items-center gap-3">
                  {result.popularCourses.length > 0 ? (
                    <ul
                      className="flex flex-wrap justify-center gap-2"
                      aria-label={messages.searchPage.popularTitle}
                    >
                      {result.popularCourses.map((course) => (
                        <li key={course.slug}>
                          <Link
                            href={coursePath(course.code)}
                            className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                          >
                            <span lang="en" className="font-latin tabular-nums">
                              {course.code}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <Link
                    href="/"
                    className="inline-flex min-h-11 items-center rounded-control text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  >
                    {messages.searchPage.browseDepartments}
                  </Link>
                </div>
              }
            />
          ) : (
            <>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {result.items.map((item) => (
                  <li key={item.id}>
                    <QuestionCard question={item} />
                  </li>
                ))}
              </ul>
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                buildHref={(nextPage) =>
                  searchPath({
                    q: query.q,
                    dept: result.activeDepartment?.slug,
                    program: result.activeProgram?.slug,
                    year: query.year,
                    exam: query.exam,
                    format: query.format,
                    sort: query.sort,
                    page: nextPage,
                  })
                }
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}

function SearchSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-64 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="hidden flex-col gap-4 lg:flex">
          <Skeleton className="h-6 w-24" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-11 w-24 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-11 w-32 rounded-full" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-12 w-full rounded-control" />
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index}>
                <QuestionCardSkeleton />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function SearchPage({ searchParams }: { searchParams: PageSearchParams }) {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <Suspense
        fallback={
          <>
            <p className="sr-only">{messages.searchPage.loading}</p>
            <SearchSkeleton />
          </>
        }
      >
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
