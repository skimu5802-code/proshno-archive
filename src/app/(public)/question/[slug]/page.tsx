import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FileText } from "lucide-react";
import { CourseCard } from "@/components/public/course-card";
import { DownloadCard, DownloadCardSkeleton } from "@/components/public/download-card";
import { StickyDownloadBar } from "@/components/public/sticky-download-bar";
import type { DownloadButtonState } from "@/components/public/download-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { FormatChip } from "@/components/shared/format-chip";
import { NotFoundError } from "@/server/errors/app-error";
import {
  formatDateBn,
  formatNumberBn,
  formatTimeBn,
  formatYearBn,
  nextMidnight,
  startOfDay,
} from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { getEnv } from "@/server/env";
import { getSessionUserForDownload } from "@/server/services/auth-service";
import { getSettings } from "@/server/services/settings-service";
import { countUserDownloadsSince } from "@/server/repositories/download-repository";
import {
  getQuestionPage,
  type QuestionPageResult,
} from "@/server/services/public-question-service";

type PageParams = Promise<{ slug: string }>;

const KIND_VARIANT = {
  regular: "neutral",
  improvement: "warning",
  special: "primary",
} as const;

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getEnv().APP_URL;
  let title: string = `${slug} ${messages.questionPage.metaQuestionSuffix} ${messages.questionPage.metaTitleSuffix}`;
  let description: string = messages.questionPage.metaDescription;
  try {
    const result: QuestionPageResult = await getQuestionPage(slug);
    const name = result.course.nameBn ?? result.course.nameEn ?? result.course.code;
    title = `${result.course.code} — ${name} ${result.question.examYear} ${messages.questionPage.metaQuestionSuffix} ${messages.questionPage.metaTitleSuffix}`;
    description = `${result.course.code} ${name} ${result.question.examYear} — ${messages.questionPage.metaDescription}`;
  } catch {
    // Fall through to the generic title; the page itself renders the 404.
  }
  const canonical = `${siteUrl}/question/${slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

async function resolveDownloadStateForCard(slug: string): Promise<{
  state: DownloadButtonState;
  price: number;
  todayCount: number;
  dailyLimit: number | null;
  resetAt: string | null;
}> {
  const token = (await cookies()).get("session")?.value;
  const user = await getSessionUserForDownload(token);
  const settings = await getSettings();
  const rawLimit = settings.daily_download_limit;
  const dailyLimit =
    typeof rawLimit === "number" && rawLimit > 0 ? rawLimit : rawLimit === 0 ? null : 50;
  const price =
    typeof settings.question_price === "number" && settings.question_price > 0
      ? settings.question_price
      : 0;
  const now = new Date();
  const resetAt = nextMidnight(now).toISOString();

  if (!user) {
    return { state: "guest", price, todayCount: 0, dailyLimit, resetAt };
  }
  if (user.role !== "student") {
    return { state: "guest", price, todayCount: 0, dailyLimit, resetAt };
  }
  if (!user.emailVerifiedAt) {
    return { state: "unverified", price, todayCount: 0, dailyLimit, resetAt };
  }
  const todayCount = await countUserDownloadsSince(user.id, startOfDay(now));
  if (dailyLimit !== null && dailyLimit > 0 && todayCount >= dailyLimit) {
    return { state: "limit", price, todayCount, dailyLimit, resetAt };
  }
  void slug;
  return { state: "ready", price, todayCount, dailyLimit, resetAt };
}

async function DownloadCardSection({
  slug,
  pdfSizeBytes,
  otherFormats,
}: {
  slug: string;
  pdfSizeBytes: string | null;
  otherFormats: { format: "docx" | "md"; sizeBytes: string | null }[];
}) {
  const resolved = await resolveDownloadStateForCard(slug);
  return (
    <DownloadCard
      slug={slug}
      state={resolved.state}
      pdfSizeBytes={pdfSizeBytes}
      otherFormats={otherFormats}
      price={resolved.price}
      todayCount={resolved.todayCount}
      dailyLimit={resolved.dailyLimit}
      resetAt={resolved.resetAt}
      showMeter={resolved.state === "ready" || resolved.state === "done"}
    />
  );
}

function buildJsonLd(result: QuestionPageResult, siteUrl: string) {
  const questionUrl = `${siteUrl}/question/${result.question.slug}`;
  const courseUrl = `${siteUrl}/course/${result.course.slug}`;
  const departmentUrl = result.context
    ? `${siteUrl}/department/${result.context.departmentSlug}`
    : `${siteUrl}/`;
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `${result.course.nameBn ?? result.course.nameEn ?? result.course.code} ${result.question.examYear} ${messages.questionPage.metaQuestionSuffix}`,
    alternateName: result.course.nameEn,
    identifier: result.course.code,
    url: questionUrl,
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
                item: `${siteUrl}/department/${result.context.departmentSlug}/${result.context.programSlug}/${result.context.academicYear}`,
              },
            ]
          : []),
        {
          "@type": "ListItem",
          position: result.context ? 5 : 2,
          name: result.course.code,
          item: courseUrl,
        },
        {
          "@type": "ListItem",
          position: result.context ? 6 : 3,
          name: `${result.question.examYear}`,
          item: questionUrl,
        },
      ],
    },
    hasPart: result.question.files.map((file) => ({
      "@type": "DigitalDocument",
      encodingFormat: file.format === "pdf" ? "application/pdf" : file.format,
    })),
  };
}

async function QuestionContent({ params }: { params: PageParams }) {
  markRequestTime();
  const { slug } = await params;

  let result: QuestionPageResult;
  try {
    result = await getQuestionPage(slug);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  const siteUrl = getEnv().APP_URL;
  const jsonLd = buildJsonLd(result, siteUrl);
  const { question, course, context } = result;
  const publishedDate = question.publishedAt ? new Date(question.publishedAt) : null;
  const otherFormats = question.files
    .filter((file) => file.format !== "pdf")
    .map((file) => ({ format: file.format as "docx" | "md", sizeBytes: file.sizeBytes }));

  const breadcrumbItems = [
    { label: messages.breadcrumb.home, href: "/" },
    ...(context
      ? [
          { label: context.departmentNameBn, href: `/department/${context.departmentSlug}` },
          {
            label: context.programNameBn,
            href: `/department/${context.departmentSlug}?program=${context.programSlug}`,
          },
          {
            label: formatYearBn(context.academicYear),
            href: `/department/${context.departmentSlug}/${context.programSlug}/${context.academicYear}`,
          },
        ]
      : []),
    { label: course.code, href: `/course/${course.slug}` },
    { label: String(question.examYear) },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumb items={breadcrumbItems} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          <div className="flex flex-col gap-3">
            <h1 className="text-h1 font-bold text-text">
              {course.nameBn ?? course.nameEn ?? course.code}{" "}
              <span lang="en" className="font-latin tabular-nums">
                {question.examYear}
              </span>{" "}
              {messages.questionPage.questionWord}
            </h1>
            {course.nameBn && course.nameEn ? (
              <p lang="en" className="font-latin text-body text-text-muted">
                {course.nameEn}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                <Link href={`/course/${course.slug}`}>
                  <span lang="en" className="font-latin tabular-nums">
                    {course.code}
                  </span>
                </Link>
              </Badge>
              <Badge variant={KIND_VARIANT[question.examKind]}>
                <span lang="en" className="font-latin tabular-nums">
                  {question.examYear}
                </span>{" "}
                · {messages.examKind[question.examKind]}
              </Badge>
              {question.sessionLabel ? (
                <Badge variant="neutral">
                  {messages.questionPage.sessionLabel}:{" "}
                  <span lang="en" className="font-latin tabular-nums">
                    {question.sessionLabel}
                  </span>
                </Badge>
              ) : null}
              {question.variant ? (
                <Badge variant="neutral">
                  {messages.questionPage.variantLabel}: <span lang="en">{question.variant}</span>
                </Badge>
              ) : null}
              {course.credit ? (
                <Badge variant="neutral">
                  {course.credit} {messages.coursePage.creditLabel}
                </Badge>
              ) : null}
            </div>
          </div>

          <Card className="py-0">
            <CardContent className="flex flex-col gap-3 px-5 py-5">
              <h2 className="text-h3 font-semibold text-text">
                {messages.questionPage.previewTitle}
              </h2>
              <div
                role="img"
                aria-label={messages.questionPage.previewAlt}
                className="flex flex-col items-center gap-2 rounded-card border border-border bg-surface px-6 py-12 text-center"
              >
                <span className="inline-flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <FileText aria-hidden="true" className="size-8" />
                </span>
                <p className="text-body font-medium text-text">
                  {messages.questionPage.previewAlt}
                </p>
                <p className="text-small text-text-muted">{messages.questionPage.previewHint}</p>
              </div>

              <dl className="grid gap-x-6 gap-y-2 text-small sm:grid-cols-2">
                {context ? (
                  <>
                    <div className="flex items-start justify-between gap-3 sm:block">
                      <dt className="text-text-muted">{messages.questionPage.departmentLabel}</dt>
                      <dd className="font-medium text-text">
                        <Link
                          href={`/department/${context.departmentSlug}`}
                          className="hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          {context.departmentNameBn}
                        </Link>
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3 sm:block">
                      <dt className="text-text-muted">{messages.questionPage.programLabel}</dt>
                      <dd className="font-medium text-text">
                        <Link
                          href={`/department/${context.departmentSlug}?program=${context.programSlug}`}
                          className="hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          {context.programNameBn}
                        </Link>
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3 sm:block">
                      <dt className="text-text-muted">{messages.questionPage.yearLabel}</dt>
                      <dd className="font-medium text-text">
                        <Link
                          href={`/department/${context.departmentSlug}/${context.programSlug}/${context.academicYear}`}
                          className="hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          {formatYearBn(context.academicYear)}
                        </Link>
                      </dd>
                    </div>
                  </>
                ) : result.departments.length > 0 ? (
                  <div className="flex items-start justify-between gap-3 sm:block">
                    <dt className="text-text-muted">{messages.questionPage.departmentLabel}</dt>
                    <dd className="font-medium text-text">{result.departments[0].nameBn}</dd>
                  </div>
                ) : null}
                <div className="flex items-start justify-between gap-3 sm:block">
                  <dt className="text-text-muted">{messages.questionPage.kindLabel}</dt>
                  <dd className="font-medium text-text">
                    {messages.examKind[question.examKind]}
                    {question.sessionLabel ? (
                      <>
                        {" · "}
                        <span lang="en" className="font-latin tabular-nums">
                          {question.sessionLabel}
                        </span>
                      </>
                    ) : null}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 sm:block">
                  <dt className="text-text-muted">{messages.questionPage.filesLabel}</dt>
                  <dd className="flex flex-wrap items-center gap-1.5">
                    {question.files.map((file) => (
                      <FormatChip key={file.format} format={file.format} />
                    ))}
                  </dd>
                </div>
                {publishedDate ? (
                  <div className="flex items-start justify-between gap-3 sm:block">
                    <dt className="text-text-muted">{messages.questionPage.publishedLabel}</dt>
                    <dd className="font-medium text-text">
                      <time dateTime={publishedDate.toISOString()}>
                        {formatDateBn(publishedDate)}
                      </time>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          {result.sameCourseQuestions.length > 0 ? (
            <section aria-labelledby="question-related-years" className="flex flex-col gap-3">
              <h2 id="question-related-years" className="text-h2 font-bold text-text">
                {messages.questionPage.relatedYearsTitle}
              </h2>
              <ul className="flex flex-wrap gap-2">
                {result.sameCourseQuestions.map((entry) => {
                  const isCurrent = entry.slug === question.slug;
                  return (
                    <li key={entry.slug}>
                      <Link
                        href={`/question/${entry.slug}`}
                        aria-current={isCurrent ? "page" : undefined}
                        className={
                          isCurrent
                            ? "inline-flex min-h-11 items-center gap-1 rounded-full border border-primary bg-primary-soft px-4 text-small font-medium text-primary"
                            : "inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        }
                      >
                        <span lang="en" className="font-latin tabular-nums">
                          {entry.examYear}
                        </span>
                        {entry.sessionLabel ? (
                          <span lang="en" className="font-latin tabular-nums text-text-muted">
                            {entry.sessionLabel}
                          </span>
                        ) : null}
                        <span className="text-text-muted">
                          · {messages.examKind[entry.examKind]}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {result.sameYearCourses.length > 0 ? (
            <section aria-labelledby="question-same-year" className="flex flex-col gap-4">
              <h2 id="question-same-year" className="text-h2 font-bold text-text">
                {messages.questionPage.sameYearTitle}
              </h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {result.sameYearCourses.map((entry) => (
                  <li key={entry.slug}>
                    <CourseCard
                      course={{
                        code: entry.code,
                        slug: entry.slug,
                        nameBn: entry.nameBn,
                        nameEn: entry.nameEn,
                        credit: null,
                        questionCount: 0,
                        latestExamYear: null,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <Suspense fallback={<DownloadCardSkeleton />}>
              <DownloadCardSection
                slug={question.slug}
                pdfSizeBytes={question.pdfSizeBytes}
                otherFormats={otherFormats}
              />
            </Suspense>
          </div>

          <Card className="py-0 lg:hidden">
            <CardContent className="flex flex-col gap-2 px-5 py-5">
              <p className="text-small text-text-muted">
                {formatNumberBn(question.downloadCount)} {messages.adminQuestions.downloads}
              </p>
              {publishedDate ? (
                <p className="text-small text-text-muted">
                  {messages.questionPage.publishedLabel}{" "}
                  <time dateTime={publishedDate.toISOString()}>{formatDateBn(publishedDate)}</time>
                </p>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>

      <div className="lg:hidden">
        <Suspense fallback={null}>
          <StickyDownloadBarSection
            slug={question.slug}
            pdfSizeBytes={question.pdfSizeBytes}
            otherFormats={otherFormats}
          />
        </Suspense>
      </div>
    </>
  );
}

async function StickyDownloadBarSection({
  slug,
  pdfSizeBytes,
  otherFormats,
}: {
  slug: string;
  pdfSizeBytes: string | null;
  otherFormats: { format: "docx" | "md"; sizeBytes: string | null }[];
}) {
  const resolved = await resolveDownloadStateForCard(slug);
  return (
    <StickyDownloadBar>
      <DownloadCard
        slug={slug}
        state={resolved.state}
        pdfSizeBytes={pdfSizeBytes}
        otherFormats={otherFormats}
        price={resolved.price}
        todayCount={resolved.todayCount}
        dailyLimit={resolved.dailyLimit}
        resetAt={resolved.resetAt}
        showMeter={false}
      />
      <p className="sr-only">
        {messages.download.limitResetAt}{" "}
        {resolved.resetAt ? formatTimeBn(new Date(resolved.resetAt)) : ""}
      </p>
    </StickyDownloadBar>
  );
}

function QuestionSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-6 w-64 max-w-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-80 max-w-full" />
        <Skeleton className="h-5 w-48" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <Skeleton className="h-64 w-full rounded-card" />
          <Skeleton className="h-40 w-full rounded-card" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-56 w-full rounded-card" />
        </div>
      </div>
    </div>
  );
}

export default function QuestionPage({ params }: { params: PageParams }) {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6 pb-28 lg:pb-6">
      <Suspense
        fallback={
          <>
            <p className="sr-only">{messages.questionPage.loading}</p>
            <QuestionSkeleton />
          </>
        }
      >
        <QuestionContent params={params} />
      </Suspense>
    </main>
  );
}
