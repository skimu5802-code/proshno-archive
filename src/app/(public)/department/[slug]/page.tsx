import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookOpen, ChevronRight, FileText, Flame, Inbox } from "lucide-react";
import { DepartmentMonogram } from "@/components/admin/department-monogram";
import { ProgramTabs } from "@/components/public/program-tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { EmptyState } from "@/components/shared/empty-state";
import { NotFoundError } from "@/server/errors/app-error";
import { formatNumberBn, formatYearBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { departmentPath, programYearPath } from "@/lib/routes";
import { getEnv } from "@/server/env";
import {
  getDepartmentPage,
  type DepartmentPageResult,
} from "@/server/services/public-department-service";
import { firstParam } from "@/server/validators/public-catalog";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> => {
  const { slug } = await params;
  const siteUrl = getEnv().APP_URL;
  let title = `${slug} ${messages.departmentPage.metaTitleSuffix}`;
  let description = messages.departmentPage.metaDescription;
  try {
    const result: DepartmentPageResult = await getDepartmentPage(slug);
    title = `${result.department.nameBn} ${messages.departmentPage.metaTitleSuffix}`;
    description = `${result.department.nameBn} — ${messages.departmentPage.metaDescription}`;
  } catch {
    // Fall through to the generic title; the page itself renders the 404.
  }
  const canonical = `${siteUrl}${departmentPath(slug)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
};

function buildJsonLd(result: DepartmentPageResult, siteUrl: string) {
  const departmentUrl = `${siteUrl}${departmentPath(result.department.slug)}`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: result.department.nameBn,
    alternateName: result.department.nameEn,
    description: `${result.department.nameBn} — ${messages.departmentPage.metaDescription}`,
    url: departmentUrl,
    isPartOf: { "@type": "WebSite", name: messages.site.nameBn, url: `${siteUrl}/` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: messages.breadcrumb.home, item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: result.department.nameBn, item: departmentUrl },
      ],
    },
    hasPart: result.popularCourses.map((course) => ({
      "@type": "Course",
      name: course.nameBn ?? course.nameEn ?? course.code,
      alternateName: course.nameEn,
      courseCode: course.code,
      url: `${siteUrl}/course/${course.slug}`,
    })),
  };
}

async function DepartmentContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ program?: string | string[] }>;
}) {
  markRequestTime();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const programParam = firstParam(query.program);

  let result: DepartmentPageResult;
  try {
    result = await getDepartmentPage(slug, { program: programParam });
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  const siteUrl = getEnv().APP_URL;
  const jsonLd = buildJsonLd(result, siteUrl);
  const { department } = result;
  const facultySortOrder = department.faculty?.sortOrder ?? null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumb
        items={[
          { label: messages.breadcrumb.home, href: "/" },
          { label: department.nameBn },
        ]}
      />

      <div className="flex items-start gap-4">
        <DepartmentMonogram
          nameBn={department.nameBn}
          code={department.code}
          facultySortOrder={facultySortOrder}
          size="lg"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-h1 font-bold text-text">{department.nameBn}</h1>
          <p lang="en" className="font-latin text-small text-text-muted">
            {department.nameEn}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {department.faculty ? (
              <Badge variant="neutral">{department.faculty.nameBn}</Badge>
            ) : null}
            <span className="inline-flex items-center gap-1.5 text-small text-text-muted">
              <BookOpen aria-hidden="true" className="size-4" />
              {formatNumberBn(result.courseCount)} {messages.departmentPage.coursesLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 text-small text-text-muted">
              <FileText aria-hidden="true" className="size-4" />
              {formatNumberBn(result.questionCount)} {messages.departmentPage.questionsLabel}
            </span>
          </div>
        </div>
      </div>

      {result.programs.length > 0 ? (
        <ProgramTabs
          departmentSlug={department.slug}
          programs={result.programs}
          activeSlug={result.activeProgram?.slug ?? null}
        />
      ) : null}

      <section aria-labelledby="department-years-title" className="flex flex-col gap-4">
        <h2 id="department-years-title" className="text-h2 font-bold text-text">
          {messages.departmentPage.yearsTitle}
        </h2>
        {result.years.length === 0 ? (
          <EmptyState
            icon={<Inbox aria-hidden="true" />}
            title={
              result.programs.length === 0
                ? messages.departmentPage.emptyDepartmentTitle
                : messages.departmentPage.emptyProgramTitle
            }
            description={
              result.programs.length === 0
                ? messages.departmentPage.emptyDepartmentHint
                : messages.departmentPage.emptyProgramHint
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {result.years.map((year) => (
              <li key={year.year}>
                <Card interactive className="relative h-full py-0">
                  <CardContent className="flex h-full flex-col gap-2 px-5 py-5">
                    <h3 className="text-h3 font-semibold text-text">
                      <Link
                        href={programYearPath(
                          department.slug,
                          result.activeProgram?.slug ?? "",
                          year.year,
                        )}
                        className="rounded-control transition-colors after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      >
                        {formatYearBn(year.year)}
                      </Link>
                    </h3>
                    <p className="flex items-center gap-2 text-small text-text-muted">
                      <span>
                        {formatNumberBn(year.courseCount)} {messages.departmentPage.coursesLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {formatNumberBn(year.questionCount)}{" "}
                        {messages.departmentPage.questionsLabel}
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="ml-auto size-5 shrink-0 text-text-muted"
                      />
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {result.popularCourses.length > 0 ? (
        <section aria-labelledby="department-popular-title" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="department-popular-title" className="text-h2 font-bold text-text">
              {messages.departmentPage.popularTitle}
            </h2>
            <p className="text-small text-text-muted">{messages.departmentPage.popularHint}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {result.popularCourses.map((course) => (
              <li key={course.slug}>
                <Card interactive className="relative py-0">
                  <CardContent className="flex items-center gap-3 px-4 py-3">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                      <Flame aria-hidden="true" className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold text-text">
                        <Link
                          href={`/course/${course.slug}`}
                          className="rounded-control transition-colors after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          {course.nameBn ?? course.nameEn ?? course.code}
                        </Link>
                      </span>
                      <span className="block text-caption text-text-muted">
                        <span lang="en" className="font-latin tabular-nums">
                          {course.code}
                        </span>
                        {" · "}
                        {formatNumberBn(course.questionCount)}{" "}
                        {messages.departmentPage.questionsCount}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function DepartmentSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex items-start gap-4">
        <Skeleton className="size-16 shrink-0 rounded-control" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-8 w-48 max-w-full" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-11 w-28 rounded-control" />
        <Skeleton className="h-11 w-28 rounded-control" />
        <Skeleton className="h-11 w-28 rounded-control" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-7 w-52" />
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <li key={index}>
              <Card className="h-full py-0">
                <CardContent className="flex flex-col gap-2 px-5 py-5">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-4 w-36" />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-7 w-40" />
        <ul className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <li key={index}>
              <Skeleton className="h-16 w-full rounded-card" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function DepartmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ program?: string | string[] }>;
}) {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <Suspense
        fallback={
          <>
            <p className="sr-only">{messages.departmentPage.loading}</p>
            <DepartmentSkeleton />
          </>
        }
      >
        <DepartmentContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
