import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Inbox, SearchX } from "lucide-react";
import { CourseCard, CourseCardSkeleton } from "@/components/public/course-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { NotFoundError } from "@/server/errors/app-error";
import { formatNumberBn, formatOrdinalBn, formatYearBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { departmentPath, programYearPath } from "@/lib/routes";
import { getEnv } from "@/server/env";
import {
  getProgramYearPage,
  type ProgramYearResult,
} from "@/server/services/public-department-service";
import { firstParam, type RawSearchParams } from "@/server/validators/public-catalog";
import { cn } from "@/lib/utils";

type PageParams = Promise<{ slug: string; program: string; year: string }>;
type PageSearchParams = Promise<RawSearchParams>;

function parseYear(raw: string): number | null {
  const year = Number.parseInt(raw, 10);
  return Number.isInteger(year) && year >= 1 && year <= 10 ? year : null;
}

function buildHref(
  departmentSlug: string,
  programSlug: string,
  year: number,
  params: { q?: string; semester?: number; sort?: "code" | "questions"; page?: number },
): string {
  return programYearPath(departmentSlug, programSlug, year, params);
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { slug, program, year: yearRaw } = await params;
  const siteUrl = getEnv().APP_URL;
  const year = parseYear(yearRaw);
  const fallbackTitle = `${program} ${messages.programYearPage.metaTitleSuffix}`;
  let title: string = fallbackTitle;
  let description: string = messages.programYearPage.metaDescription;
  if (year !== null) {
    try {
      const result: ProgramYearResult = await getProgramYearPage(slug, program, year, {});
      title = `${result.department.nameBn} › ${result.program.nameBn} › ${formatYearBn(year)} ${messages.programYearPage.metaTitleSuffix}`;
      description = `${result.department.nameBn} ${result.program.nameBn} ${formatYearBn(year)} — ${messages.programYearPage.metaDescription}`;
    } catch {
      // Fall through to the generic title; the page itself renders the 404.
    }
  }
  const canonical =
    year !== null
      ? `${siteUrl}${buildHref(slug, program, year, {})}`
      : `${siteUrl}${departmentPath(slug)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

async function ProgramYearContent({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  markRequestTime();
  const [{ slug, program, year: yearRaw }, query] = await Promise.all([params, searchParams]);
  const year = parseYear(yearRaw);
  if (year === null) {
    notFound();
  }

  let result: ProgramYearResult;
  try {
    result = await getProgramYearPage(slug, program, year, {
      q: firstParam(query.q),
      semester: firstParam(query.semester),
      sort: firstParam(query.sort),
      page: firstParam(query.page),
    });
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  const siteUrl = getEnv().APP_URL;
  const departmentUrl = `${siteUrl}${departmentPath(result.department.slug)}`;
  const pageUrl = `${siteUrl}${buildHref(result.department.slug, result.program.slug, year, {
    q: result.query.q,
    semester: result.query.semester,
    sort: result.query.sort,
    page: result.page,
  })}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${result.department.nameBn} › ${result.program.nameBn} › ${formatYearBn(year)}`,
    url: pageUrl,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: messages.breadcrumb.home, item: `${siteUrl}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: result.department.nameBn,
          item: departmentUrl,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: result.program.nameBn,
          item: `${departmentUrl}?program=${encodeURIComponent(result.program.slug)}`,
        },
        { "@type": "ListItem", position: 4, name: formatYearBn(year), item: pageUrl },
      ],
    },
    hasPart: result.courses.map((course) => ({
      "@type": "Course",
      name: course.nameBn ?? course.nameEn ?? course.code,
      courseCode: course.code,
      url: `${siteUrl}/course/${course.slug}`,
    })),
  };

  const { query: activeQuery } = result;
  const hasActiveFilter =
    Boolean(activeQuery.q?.trim()) ||
    activeQuery.semester !== undefined ||
    activeQuery.sort !== "code";
  const showSemesters = result.semesters.length > 0;
  const chipBase =
    "inline-flex min-h-11 items-center gap-1 rounded-full border px-4 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
  const chipActive = "border-primary bg-primary-soft text-primary";
  const chipIdle = "border-border bg-bg text-text hover:bg-surface";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumb
        items={[
          { label: messages.breadcrumb.home, href: "/" },
          { label: result.department.nameBn, href: departmentPath(result.department.slug) },
          {
            label: result.program.nameBn,
            href: departmentPath(result.department.slug, result.program.slug),
          },
          { label: formatYearBn(year) },
        ]}
      />

      <div className="flex flex-col gap-1">
        <h1 className="text-h1 font-bold text-text">
          {result.department.nameBn}
          <span aria-hidden="true" className="mx-2 text-text-muted">
            ›
          </span>
          {result.program.nameBn}
          <span aria-hidden="true" className="mx-2 text-text-muted">
            ›
          </span>
          {formatYearBn(year)}
        </h1>
        <p className="text-body text-text-muted" aria-live="polite">
          {formatNumberBn(result.total)} {messages.programYearPage.coursesCount}
        </p>
      </div>

      <form
        method="get"
        action={buildHref(result.department.slug, result.program.slug, year, {})}
        className="flex flex-col gap-3"
      >
        {activeQuery.semester !== undefined ? (
          <input type="hidden" name="semester" value={activeQuery.semester} />
        ) : null}
        {activeQuery.sort !== "code" ? (
          <input type="hidden" name="sort" value={activeQuery.sort} />
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="program-year-search">{messages.programYearPage.searchLabel}</Label>
            <Input
              id="program-year-search"
              name="q"
              type="search"
              autoComplete="off"
              defaultValue={activeQuery.q ?? ""}
              placeholder={messages.programYearPage.searchPlaceholder}
            />
          </div>
          <Button type="submit" variant="secondary">
            {messages.programYearPage.searchButton}
          </Button>
        </div>

        {showSemesters ? (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={messages.programYearPage.semesterLabel}
          >
            <Link
              href={buildHref(result.department.slug, result.program.slug, year, {
                q: activeQuery.q,
                sort: activeQuery.sort,
              })}
              aria-pressed={activeQuery.semester === undefined}
              aria-current={activeQuery.semester === undefined ? "page" : undefined}
              className={cn(chipBase, activeQuery.semester === undefined ? chipActive : chipIdle)}
            >
              {messages.programYearPage.semesterAll}
            </Link>
            {result.semesters.map((semester) => {
              const isActive = activeQuery.semester === semester;
              return (
                <Link
                  key={semester}
                  href={buildHref(result.department.slug, result.program.slug, year, {
                    q: activeQuery.q,
                    semester,
                    sort: activeQuery.sort,
                  })}
                  aria-pressed={isActive}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(chipBase, isActive ? chipActive : chipIdle)}
                >
                  {formatOrdinalBn(semester)}
                </Link>
              );
            })}
          </div>
        ) : null}

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={messages.programYearPage.sortLabel}
        >
          {(
            [
              { value: "code", label: messages.programYearPage.sortByCode },
              { value: "questions", label: messages.programYearPage.sortByQuestions },
            ] as const
          ).map((option) => {
            const isActive = activeQuery.sort === option.value;
            return (
              <Link
                key={option.value}
                href={buildHref(result.department.slug, result.program.slug, year, {
                  q: activeQuery.q,
                  semester: activeQuery.semester,
                  sort: option.value,
                })}
                aria-pressed={isActive}
                aria-current={isActive ? "page" : undefined}
                className={cn(chipBase, isActive ? chipActive : chipIdle)}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </form>

      {result.courses.length === 0 ? (
        <EmptyState
          icon={hasActiveFilter ? <SearchX aria-hidden="true" /> : <Inbox aria-hidden="true" />}
          title={
            hasActiveFilter
              ? messages.programYearPage.noResultsTitle
              : messages.programYearPage.emptyTitle
          }
          description={
            hasActiveFilter
              ? messages.programYearPage.noResultsHint
              : messages.programYearPage.emptyHint
          }
          action={
            hasActiveFilter ? (
              <Button asChild variant="secondary">
                <Link href={buildHref(result.department.slug, result.program.slug, year, {})}>
                  {messages.programYearPage.clearFilters}
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {result.courses.map((course) => (
              <li key={course.slug}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            buildHref={(nextPage) =>
              buildHref(result.department.slug, result.program.slug, year, {
                q: activeQuery.q,
                semester: activeQuery.semester,
                sort: activeQuery.sort,
                page: nextPage,
              })
            }
          />
        </>
      )}
    </>
  );
}

function ProgramYearSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-12 w-full max-w-md rounded-control" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-11 w-16 rounded-full" />
          <Skeleton className="h-11 w-16 rounded-full" />
          <Skeleton className="h-11 w-16 rounded-full" />
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <li key={index}>
            <CourseCardSkeleton />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProgramYearPage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <Suspense
        fallback={
          <>
            <p className="sr-only">{messages.programYearPage.loading}</p>
            <ProgramYearSkeleton />
          </>
        }
      >
        <ProgramYearContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
