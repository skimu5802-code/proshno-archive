import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BookOpen, Download, GraduationCap, Inbox, LogIn, Search } from "lucide-react";
import { DepartmentFilter } from "@/components/public/department-filter";
import { DepartmentTileSkeleton } from "@/components/public/department-tile";
import { HeroPapers } from "@/components/public/hero-papers";
import { QuestionCard, QuestionCardSkeleton } from "@/components/public/question-card";
import { YourDepartment } from "@/components/public/your-department";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchField } from "@/components/shared/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { getEnv } from "@/server/env";
import { getHomeData } from "@/server/services/home-service";

export function generateMetadata(): Metadata {
  const siteUrl = getEnv().APP_URL;
  return {
    title: { absolute: messages.home.metaTitle },
    description: messages.home.metaDescription,
    alternates: { canonical: `${siteUrl}/` },
    openGraph: {
      title: { absolute: messages.home.metaTitle },
      description: messages.home.metaDescription,
      url: `${siteUrl}/`,
      type: "website",
    },
  };
}

const PROGRAM_ICONS = [GraduationCap, BookOpen, BookOpen, GraduationCap] as const;

async function HomeContent() {
  markRequestTime();
  const data = await getHomeData();
  const siteUrl = getEnv().APP_URL;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: messages.site.nameBn,
    url: `${siteUrl}/`,
    description: messages.home.metaDescription,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={query}`,
      "query-input": "required name=query",
    },
  };

  const popularDepartments = data.departments.slice(0, 6).map((department) => ({
    slug: department.slug,
    nameBn: department.nameBn,
  }));
  const popularCourses = data.popularCourses.map((course) => ({
    code: course.code,
    slug: course.slug,
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="bg-gradient-to-b from-primary-soft to-bg">
        <div className="container-page grid gap-8 py-10 lg:grid-cols-12 lg:py-16">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <h1 className="text-display font-bold text-text">{messages.home.heroTitle}</h1>
            <p className="max-w-xl text-body text-text-muted">{messages.home.heroSub}</p>
            <div className="max-w-xl">
              <SearchField
                variant="hero"
                popularDepartments={popularDepartments}
                popularCourses={popularCourses}
              />
              <p className="mt-2 text-small text-text-muted">{messages.search.hint}</p>
            </div>
            {data.popularCourses.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-small font-medium text-text-muted">
                  {messages.home.popularLabel}
                </p>
                <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
                  {data.popularCourses.map((course) => (
                    <li key={course.slug} className="shrink-0">
                      <Link
                        href={`/course/${course.slug}`}
                        className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      >
                        <span lang="en" className="font-latin tabular-nums">
                          {course.code}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <div
            className="hidden items-center justify-center lg:col-span-5 lg:flex"
            aria-hidden="true"
          >
            <HeroPapers />
          </div>
        </div>
      </section>

      <div className="container-page flex flex-col gap-10 py-8 lg:gap-14 lg:py-12">
        {data.stats ? (
          <section aria-label={messages.home.statQuestions} className="grid grid-cols-3 gap-3">
            <div className="rounded-card border border-border bg-surface px-4 py-4 text-center">
              <p className="text-h2 font-bold text-text">{formatNumberBn(data.stats.questions)}</p>
              <p className="text-caption text-text-muted">{messages.home.statQuestions}</p>
            </div>
            <div className="rounded-card border border-border bg-surface px-4 py-4 text-center">
              <p className="text-h2 font-bold text-text">
                {formatNumberBn(data.stats.departments)}
              </p>
              <p className="text-caption text-text-muted">{messages.home.statDepartments}</p>
            </div>
            <div className="rounded-card border border-border bg-surface px-4 py-4 text-center">
              <p className="text-h2 font-bold text-text">{formatNumberBn(data.stats.courses)}</p>
              <p className="text-caption text-text-muted">{messages.home.statCourses}</p>
            </div>
          </section>
        ) : null}

        <YourDepartment departments={data.departments} />

        {data.programs.length > 0 ? (
          <section aria-labelledby="home-programs-title" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="home-programs-title" className="text-h2 font-bold text-text">
                {messages.home.programsTitle}
              </h2>
              <p className="text-body text-text-muted">{messages.home.programsHint}</p>
            </div>
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {data.programs.map((program, index) => {
                const Icon = PROGRAM_ICONS[index % PROGRAM_ICONS.length];
                return (
                  <li key={program.slug}>
                    <Card interactive className="h-full py-0">
                      <CardContent className="flex h-full flex-col gap-2 px-4 py-4">
                        <span className="inline-flex size-11 items-center justify-center rounded-control bg-primary-soft text-primary">
                          <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <Link
                          href={`/department/${data.departments[0]?.slug ?? ""}`}
                          className="rounded-control text-body font-semibold text-text transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          {program.nameBn}
                        </Link>
                        <span lang="en" className="font-latin text-small text-text-muted">
                          {program.nameEn}
                        </span>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="home-departments-title" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="home-departments-title" className="text-h2 font-bold text-text">
              {messages.home.departmentsTitle}
            </h2>
            <p className="text-body text-text-muted">{messages.home.departmentsHint}</p>
          </div>
          <DepartmentFilter departments={data.departments} />
        </section>

        <section aria-labelledby="home-recent-title" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="home-recent-title" className="text-h2 font-bold text-text">
                {messages.home.recentTitle}
              </h2>
              <p className="text-body text-text-muted">{messages.home.recentHint}</p>
            </div>
            {data.recentQuestions.length > 0 ? (
              <Link
                href="/recent"
                className="inline-flex min-h-11 items-center gap-1 rounded-control text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {messages.home.viewAll}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            ) : null}
          </div>
          {data.recentQuestions.length === 0 ? (
            <EmptyState
              icon={<Inbox aria-hidden="true" />}
              title={messages.home.comingSoonTitle}
              description={messages.home.comingSoonHint}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.recentQuestions.map((question) => (
                <li key={question.id}>
                  <QuestionCard question={question} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="home-how-title" className="flex flex-col gap-4">
          <h2 id="home-how-title" className="text-h2 font-bold text-text">
            {messages.home.howTitle}
          </h2>
          <ol className="grid gap-4 md:grid-cols-3">
            <li>
              <Card className="h-full py-0">
                <CardContent className="flex h-full flex-col gap-2 px-5 py-5">
                  <span className="inline-flex size-11 items-center justify-center rounded-control bg-primary-soft text-primary">
                    <Search aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="text-h3 font-semibold text-text">{messages.home.step1Title}</h3>
                  <p className="text-body text-text-muted">{messages.home.step1Body}</p>
                </CardContent>
              </Card>
            </li>
            <li>
              <Card className="h-full py-0">
                <CardContent className="flex h-full flex-col gap-2 px-5 py-5">
                  <span className="inline-flex size-11 items-center justify-center rounded-control bg-primary-soft text-primary">
                    <LogIn aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="text-h3 font-semibold text-text">{messages.home.step2Title}</h3>
                  <p className="text-body text-text-muted">{messages.home.step2Body}</p>
                </CardContent>
              </Card>
            </li>
            <li>
              <Card className="h-full py-0">
                <CardContent className="flex h-full flex-col gap-2 px-5 py-5">
                  <span className="inline-flex size-11 items-center justify-center rounded-control bg-primary-soft text-primary">
                    <Download aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="text-h3 font-semibold text-text">{messages.home.step3Title}</h3>
                  <p className="text-body text-text-muted">{messages.home.step3Body}</p>
                </CardContent>
              </Card>
            </li>
          </ol>
        </section>
      </div>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div aria-hidden="true">
      <section className="bg-gradient-to-b from-primary-soft to-bg">
        <div className="container-page flex flex-col gap-4 py-10 lg:py-16">
          <Skeleton className="h-12 w-72 max-w-full" />
          <Skeleton className="h-6 w-full max-w-xl" />
          <Skeleton className="h-14 w-full max-w-xl rounded-panel" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-24 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
        </div>
      </section>
      <div className="container-page flex flex-col gap-10 py-8 lg:gap-14 lg:py-12">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-56" />
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index}>
                <DepartmentTileSkeleton />
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-48" />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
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

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <>
          <p className="sr-only">{messages.home.loading}</p>
          <HomeSkeleton />
        </>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
