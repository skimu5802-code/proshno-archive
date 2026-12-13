import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { Inbox } from "lucide-react";
import { QuestionRow, QuestionRowSkeleton, yearHeadingClassName } from "@/components/public/question-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { EmptyState } from "@/components/shared/empty-state";
import type { DownloadButtonState } from "@/components/public/download-button";
import { NotFoundError } from "@/server/errors/app-error";
import { formatOrdinalBn, formatYearBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { canonicalCourseSlug, coursePath, isCanonicalCourseSlug, programYearPath } from "@/lib/routes";
import { getEnv } from "@/server/env";
import { getSessionUser } from "@/server/services/auth-service";
import { getCoursePage, type CoursePageResult } from "@/server/services/public-course-service";
import { firstParam } from "@/server/validators/public-catalog";
import { cn } from "@/lib/utils";

type PageParams = Promise<{ code: string }>;
type PageSearchParams = Promise<{ year?: string | string[] }>;

async function resolveDownloadState(): Promise<DownloadButtonState> {
  const token = (await cookies()).get("session")?.value;
  if (!token) {
    return "guest";
  }
  const user = await getSessionUser(token);
  if (!user) {
    return "guest";
  }
  return user.emailVerifiedAt ? "ready" : "unverified";
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { code } = await params;
  const siteUrl = getEnv().APP_URL;
  let title = `${code} ${messages.coursePage.metaTitleSuffix}`;
  let description = messages.coursePage.metaDescription;
  try {
    const result: CoursePageResult = await getCoursePage(code);
    const name = result.course.nameBn ?? result.course.nameEn ?? result.course.code;
    title = `${result.course.code} â€” ${name} ${messages.coursePage.metaTitleSuffix}`;
    description = `${result.course.code} ${name} â€” ${messages.coursePage.metaDescription}`;
  } catch {
    // Fall through to the generic title; the page itself renders the 404.
  }
  const canonical = `${siteUrl}/course/${canonicalCourseSlug(code)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

async function CourseContent({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  markRequestTime();
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const yearParam = firstParam(query.year);
  const requestedYear =
    yearParam !== undefined && /^\d{4}$/.test(yearParam)
      ? Number.parseInt(yearParam, 10)
      : undefined;
  const selectedYear =
    requestedYear !== undefined && requestedYear >= 1900 && requestedYear <= 2100 ? requestedYear : undefined;

  let result: CoursePageResult;
  try {
    result = await getCoursePage(code, { year: selectedYear });
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  if (!isCanonicalCourseSlug(code, result.course.code)) {
    permanentRedirect(coursePath(result.course.code, selectedYear));
  }

  const downloadState = await resolveDownloadState();
  const siteUrl = getEnv().APP_URL;
  const courseUrl = `${siteUrl}/course/${result.canonicalSlug}`;
  const departmentUrl = result.context
    ? `${siteUrl}/department/${result.context.departmentSlug}`
    : `${siteUrl}/`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: result.course.nameBn ?? result.course.nameEn ?? result.course.code,
    alternateName: result.course.nameEn,
    identifier: result.course.code,
    url: courseUrl,
    inLanguage: "bn",
    isPartOf: { "@type": "WebSite", name: messages.site.nameBn, url: `${siteUrl}/` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: messages.breadcrumb.home, item: `${siteUrl}/` },
        ...(result.context
          ? [
              {
                "@type": "ListItem",
                position: 2,
                name: result.context.departmentNameBn,
                item: departmentUrl,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: result.context.programNameBn,
                item: `${departmentUrl}?program=${encodeURIComponent(result.context.programSlug)}`,
              },
              {
                "@type": "ListItem",
                position: 4,
                name: formatYearBn(result.context.academicYear),
                item: `${siteUrl}${programYearPath(
                  result.context.departmentSlug,
                  result.context.programSlug,
                  result.context.academicYear,
                )}`,
              },
            ]
          : []),
        {
          "@type": "ListItem",
          position: result.context ? 5 : 2,
          name: result.course.code,
          item: courseUrl,
        },
      ],
    },
  };

  const breadcrumbItems = [
    { label: messages.breadcrumb.home, href: "/" },
    ...(result.context
      ? [
          {
            label: result.context.departmentNameBn,
            href: `/department/${result.context.departmentSlug}`,
          },
          {
            label: result.context.programNameBn,
            href: `/department/${result.context.departmentSlug}?program=${result.context.programSlug}`,
          },
          {
            label: formatYearBn(result.context.academicYear),
            href: programYearPath(
              result.context.departmentSlug,
              result.context.programSlug,
              result.context.academicYear,
            ),
          },
        ]
      : []),
    { label: result.course.code },
  ];

  const grouped = new Map<number, CoursePageResult["questions"]>();
  for (const question of result.questions) {
    const group = grouped.get(question.examYear) ?? [];
    group.push(question);
    grouped.set(question.examYear, group);
  }
  const groupedYears = [...grouped.entries()].sort((a, b) => b[0] - a[0]);
  const isFiltered = selectedYear !== undefined;

  const renderAside = (idSuffix: string) => (
    <>
      <Card className="py-0">
        <CardContent className="flex flex-col gap-3 px-5 py-5">
          <h2 className="text-h3 font-semibold text-text">{messages.coursePage.infoTitle}</h2>
          <dl className="flex flex-col gap-2 text-small">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-text-muted">{messages.coursePage.codeLabel}</dt>
              <dd lang="en" className="font-latin font-medium tabular-nums text-text">
                {result.course.code}
              </dd>
            </div>
            {result.course.credit ? (
              <div className="flex items-start justify-between gap-3">
                <dt className="text-text-muted">{messages.coursePage.creditLabel}</dt>
                <dd className="font-medium text-text">
                  {result.course.credit} {messages.coursePage.creditLabel}
                </dd>
              </div>
            ) : null}
            {result.course.nameBn ? (
              <div className="flex items-start justify-between gap-3">
                <dt className="text-text-muted">{messages.coursePage.nameBnLabel}</dt>
                <dd className="text-right font-medium text-text">{result.course.nameBn}</dd>
              </div>
            ) : null}
            {result.course.nameEn ? (
              <div className="flex items-start justify-between gap-3">
                <dt className="text-text-muted">{messages.coursePage.nameEnLabel}</dt>
                <dd lang="en" className="text-right font-latin font-medium text-text">
                  {result.course.nameEn}
                </dd>
              </div>
            ) : null}
            {result.context ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-muted">{messages.coursePage.departmentsLabel}</dt>
                  <dd className="text-right font-medium text-text">
                    {result.context.departmentNameBn}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-muted">{messages.coursePage.programsLabel}</dt>
                  <dd className="text-right font-medium text-text">
                    {result.context.programNameBn}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-muted">{formatYearBn(result.context.academicYear)}</dt>
                  <dd className="text-right font-medium text-text">
                    {result.context.semester
                      ? `${formatOrdinalBn(result.context.semester)} ${messages.programYearPage.semesterLabel}`
                      : formatYearBn(result.context.academicYear)}
                  </dd>
                </div>
                {result.context.syllabusSession ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-text-muted">{messages.departmentPage.yearsTitle}</dt>
                    <dd lang="en" className="font-latin font-medium tabular-nums text-text">
                      {result.context.syllabusSession}
                    </dd>
                  </div>
                ) : null}
              </>
            ) : null}
          </dl>
        </CardContent>
      </Card>

      {result.relatedCourses.length > 0 ? (
        <section aria-labelledby={`course-same-year-title${idSuffix}`} className="flex flex-col gap-3">
          <h2 id={`course-same-year-title${idSuffix}`} className="text-h2 font-bold text-text">
            {messages.coursePage.sameYearTitle}
          </h2>
          <ul className="flex flex-col gap-2">
            {result.relatedCourses.map((course) => (
              <li key={course.slug}>
                <Link
                  href={coursePath(course.code)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-card border border-border bg-bg px-4 py-3 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  <span className="min-w-0">
                    <span className="block truncate">
                      {course.nameBn ?? course.nameEn ?? course.code}
                    </span>
                    <span lang="en" className="block font-latin text-caption tabular-nums text-text-muted">
                      {course.code}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );

  const pillBase =
    "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
  const pillActive = "border-primary bg-primary-soft text-primary";
  const pillIdle = "border-border bg-bg text-text hover:bg-surface";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumb items={breadcrumbItems} />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            <span lang="en" className="font-latin tabular-nums">
              {result.course.code}
            </span>
          </Badge>
          {result.course.credit ? (
            <Badge variant="neutral">
              {result.course.credit} {messages.coursePage.creditLabel}
            </Badge>
          ) : null}
        </div>
        <h1 className="text-h1 font-bold text-text">
          {result.course.nameBn ?? result.course.nameEn ?? result.course.code}
        </h1>
        {result.course.nameBn && result.course.nameEn ? (
          <p lang="en" className="font-latin text-body text-text-muted">
            {result.course.nameEn}
          </p>
        ) : null}
        {result.departments.length > 0 ? (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-small font-medium text-text-muted">
              {messages.coursePage.inDepartments}:
            </span>
            {result.departments.map((department) => (
              <Link
                key={department.slug}
                href={`/department/${department.slug}`}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-3 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {department.nameBn}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-8">
          {result.examYears.length > 0 ? (
            <nav
              aria-label={messages.coursePage.selectYearLabel}
              className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0"
            >
              <ul className="flex w-max gap-2">
                <li>
                  <Link
                    href={coursePath(result.course.code)}
                    aria-current={!isFiltered ? "page" : undefined}
                    aria-pressed={!isFiltered}
                    className={cn(pillBase, !isFiltered ? pillActive : pillIdle)}
                  >
                    {messages.coursePage.allYears}
                  </Link>
                </li>
                {result.examYears.map((year) => {
                  const isActive = selectedYear === year;
                  return (
                    <li key={year}>
                      <Link
                        href={coursePath(result.course.code, year)}
                        aria-current={isActive ? "page" : undefined}
                        aria-pressed={isActive}
                        className={cn(pillBase, isActive ? pillActive : pillIdle)}
                      >
                        <span lang="en" className="font-latin tabular-nums">
                          {year}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}

          {result.questions.length === 0 ? (
            <EmptyState
              icon={<Inbox aria-hidden="true" />}
              title={messages.coursePage.emptyTitle}
              description={messages.coursePage.emptyHint}
            />
          ) : isFiltered ? (
            <ul className="flex flex-col gap-3">
              {result.questions.map((question) => (
                <li key={question.id}>
                  <QuestionRow question={question} downloadState={downloadState} />
                </li>
              ))}
            </ul>
          ) : (
            groupedYears.map(([year, rows]) => (
              <section key={year} aria-labelledby={`course-year-${year}`} className="flex flex-col gap-3">
                <h2 id={`course-year-${year}`} className={yearHeadingClassName()}>
                  <span lang="en" className="font-latin tabular-nums">
                    {year}
                  </span>
                </h2>
                <ul className="flex flex-col gap-3">
                  {rows.map((question) => (
                    <li key={question.id}>
                      <QuestionRow question={question} downloadState={downloadState} />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>

        <aside className="hidden flex-col gap-6 md:flex lg:col-span-4">
          <div className="flex flex-col gap-6 lg:sticky lg:top-24">{renderAside("")}</div>
        </aside>
      </div>

      {/* Small screens: course info collapses into an accordion above the list */}
      <details className="rounded-card border border-border bg-surface md:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-body font-semibold text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg">
          {messages.coursePage.infoTitle}
        </summary>
        <div className="px-4 pb-4">{renderAside("-mobile")}</div>
      </details>
    </>
  );
}

function CourseSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex gap-2">
            <Skeleton className="h-11 w-16 rounded-full" />
            <Skeleton className="h-11 w-20 rounded-full" />
            <Skeleton className="h-11 w-20 rounded-full" />
          </div>
          <ul className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index}>
                <QuestionRowSkeleton />
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden flex-col gap-4 lg:col-span-4 lg:flex">
          <Skeleton className="h-48 w-full rounded-card" />
        </div>
      </div>
    </div>
  );
}

export default function CoursePage({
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
            <p className="sr-only">{messages.coursePage.loading}</p>
            <CourseSkeleton />
          </>
        }
      >
        <CourseContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
