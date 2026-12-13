import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Inbox } from "lucide-react";
import { QuestionCard, QuestionCardSkeleton } from "@/components/public/question-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { getEnv } from "@/server/env";
import { getRecentQuestions } from "@/server/services/public-recent-question-service";
import { RECENT_PAGE_SIZE } from "@/server/validators/public-question";

type RecentSearchParams = Promise<{ program?: string | string[]; page?: string | string[] }>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function buildRecentHref(program: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (program) {
    params.set("program", program);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const query = params.toString();
  return query ? `/recent?${query}` : "/recent";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: RecentSearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  const program = firstParam(params.program);
  const pageParam = firstParam(params.page);
  const page = pageParam ? Number.parseInt(pageParam, 10) : 1;
  const siteUrl = getEnv().APP_URL;
  const canonical = `${siteUrl}${buildRecentHref(program, Number.isFinite(page) && page > 0 ? page : 1)}`;

  return {
    title: messages.recent.title,
    description: messages.recent.metaDescription,
    alternates: { canonical },
    openGraph: {
      title: messages.recent.title,
      description: messages.recent.metaDescription,
      url: canonical,
      type: "website",
    },
  };
}

async function RecentContent({ searchParams }: { searchParams: RecentSearchParams }) {
  markRequestTime();
  const params = await searchParams;
  const program = firstParam(params.program);
  const pageParam = firstParam(params.page);
  const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : 1;
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const result = await getRecentQuestions({ program, page });
  const activeProgram = result.program;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: messages.recent.title,
    description: messages.recent.metaDescription,
    url: `${getEnv().APP_URL}${buildRecentHref(activeProgram?.slug, result.page)}`,
    hasPart: result.items.map((item) => ({
      "@type": "LearningResource",
      name: item.courseNameBn ?? item.courseNameEn ?? item.courseCode,
      url: `${getEnv().APP_URL}/question/${item.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="flex flex-col gap-2">
        <h1 className="text-h1 font-bold text-text">{messages.recent.title}</h1>
        <p className="text-body text-text-muted">{messages.recent.description}</p>
        {result.total > 0 ? (
          <p className="text-small text-text-muted" aria-live="polite">
            {formatNumberBn(result.total)} {messages.recent.totalLabel}
            {activeProgram ? `: ${activeProgram.nameBn}` : ""}
          </p>
        ) : null}
      </div>

      <nav aria-label={messages.recent.filterLabel} className="flex flex-wrap gap-2">
        <Link
          href="/recent"
          aria-current={activeProgram ? undefined : "page"}
          className={
            activeProgram
              ? "inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              : "inline-flex min-h-11 items-center rounded-full border border-primary bg-primary-soft px-4 text-small font-medium text-primary"
          }
        >
          {messages.recent.allPrograms}
        </Link>
        {result.programs.map((programOption) => {
          const isActive = activeProgram?.slug === programOption.slug;
          return isActive ? (
            <span
              key={programOption.slug}
              aria-current="page"
              className="inline-flex min-h-11 items-center rounded-full border border-primary bg-primary-soft px-4 text-small font-medium text-primary"
            >
              {programOption.nameBn}
            </span>
          ) : (
            <Link
              key={programOption.slug}
              href={buildRecentHref(programOption.slug, 1)}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {programOption.nameBn}
            </Link>
          );
        })}
      </nav>

      {result.items.length === 0 ? (
        <EmptyState
          icon={<Inbox aria-hidden="true" />}
          title={activeProgram ? messages.recent.filteredEmptyTitle : messages.recent.emptyTitle}
          description={
            activeProgram ? messages.recent.filteredEmptyHint : messages.recent.emptyHint
          }
          action={
            activeProgram ? (
              <Link
                href="/recent"
                className="inline-flex min-h-11 items-center rounded-control bg-primary px-4 text-small font-medium text-primary-contrast transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {messages.recent.clearFilter}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <li key={item.id}>
                <QuestionCard question={item} />
              </li>
            ))}
          </ul>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            buildHref={(nextPage) => buildRecentHref(activeProgram?.slug, nextPage)}
          />
        </>
      )}
    </>
  );
}

function RecentSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2" aria-hidden="true">
        <div className="h-9 w-48 animate-pulse rounded-control bg-surface-2" />
        <div className="h-5 w-72 max-w-full animate-pulse rounded-control bg-surface-2" />
      </div>
      <div className="flex flex-wrap gap-2" aria-hidden="true">
        <div className="h-11 w-32 animate-pulse rounded-full bg-surface-2" />
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: RECENT_PAGE_SIZE }).map((_, index) => (
          <li key={index}>
            <QuestionCardSkeleton />
          </li>
        ))}
      </ul>
    </>
  );
}

export default function RecentPage({ searchParams }: { searchParams: RecentSearchParams }) {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6">
      <Suspense
        fallback={
          <>
            <p className="sr-only">{messages.recent.loading}</p>
            <RecentSkeleton />
          </>
        }
      >
        <RecentContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
