import Link from "next/link";
import { formatNumberBn, formatOrdinalBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { searchPath, type SearchPageParams } from "@/lib/routes";
import { cn } from "@/lib/utils";

export interface SearchFilterOption {
  slug: string;
  nameBn: string;
  nameEn: string;
}

const chipClass =
  "inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
const chipActive = "border-primary bg-primary-soft text-primary";
const chipIdle = "border-border bg-bg text-text hover:bg-surface";

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-small font-semibold text-text">{title}</legend>
      {children}
    </fieldset>
  );
}

export function SearchFilters({
  query,
  departments,
  programs,
  examYears,
  activeDepartmentSlug,
  activeProgramSlug,
}: {
  query: SearchPageParams;
  departments: SearchFilterOption[];
  programs: SearchFilterOption[];
  examYears: number[];
  activeDepartmentSlug: string | null;
  activeProgramSlug: string | null;
}) {
  const withParams = (patch: Partial<SearchPageParams>) =>
    searchPath({ ...query, ...patch, page: undefined });

  return (
    <form method="get" action="/search" className="flex flex-col gap-5">
      <FilterSection title={messages.searchPage.departmentLabel}>
        <div className="flex flex-wrap gap-2">
          <Link
            href={withParams({ dept: undefined })}
            aria-current={!activeDepartmentSlug ? "page" : undefined}
            aria-pressed={!activeDepartmentSlug}
            className={cn(chipClass, !activeDepartmentSlug ? chipActive : chipIdle)}
          >
            {messages.searchPage.allDepartments}
          </Link>
          {departments.map((department) => {
            const isActive = department.slug === activeDepartmentSlug;
            return (
              <Link
                key={department.slug}
                href={withParams({ dept: department.slug })}
                aria-current={isActive ? "page" : undefined}
                aria-pressed={isActive}
                className={cn(chipClass, isActive ? chipActive : chipIdle)}
              >
                {department.nameBn}
              </Link>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title={messages.searchPage.programLabel}>
        <div className="flex flex-wrap gap-2">
          <Link
            href={withParams({ program: undefined })}
            aria-current={!activeProgramSlug ? "page" : undefined}
            aria-pressed={!activeProgramSlug}
            className={cn(chipClass, !activeProgramSlug ? chipActive : chipIdle)}
          >
            {messages.searchPage.allPrograms}
          </Link>
          {programs.map((program) => {
            const isActive = program.slug === activeProgramSlug;
            return (
              <Link
                key={program.slug}
                href={withParams({ program: program.slug })}
                aria-current={isActive ? "page" : undefined}
                aria-pressed={isActive}
                className={cn(chipClass, isActive ? chipActive : chipIdle)}
              >
                {program.nameBn}
              </Link>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title={messages.searchPage.yearLabel}>
        <div className="flex flex-wrap gap-2">
          <Link
            href={withParams({ year: undefined })}
            aria-current={query.year === undefined ? "page" : undefined}
            aria-pressed={query.year === undefined}
            className={cn(chipClass, query.year === undefined ? chipActive : chipIdle)}
          >
            {messages.searchPage.allYears}
          </Link>
          {[1, 2, 3, 4].map((year) => {
            const isActive = query.year === year;
            return (
              <Link
                key={year}
                href={withParams({ year })}
                aria-current={isActive ? "page" : undefined}
                aria-pressed={isActive}
                className={cn(chipClass, isActive ? chipActive : chipIdle)}
              >
                {formatOrdinalBn(year)}
              </Link>
            );
          })}
        </div>
      </FilterSection>

      {examYears.length > 0 ? (
        <FilterSection title={messages.searchPage.examLabel}>
          <div className="flex flex-wrap gap-2">
            <Link
              href={withParams({ exam: undefined })}
              aria-current={query.exam === undefined ? "page" : undefined}
              aria-pressed={query.exam === undefined}
              className={cn(chipClass, query.exam === undefined ? chipActive : chipIdle)}
            >
              {messages.searchPage.allExams}
            </Link>
            {examYears.map((year) => {
              const isActive = query.exam === year;
              return (
                <Link
                  key={year}
                  href={withParams({ exam: year })}
                  aria-current={isActive ? "page" : undefined}
                  aria-pressed={isActive}
                  className={cn(chipClass, isActive ? chipActive : chipIdle)}
                >
                  <span lang="en" className="font-latin tabular-nums">
                    {year}
                  </span>
                </Link>
              );
            })}
          </div>
        </FilterSection>
      ) : null}

      <FilterSection title={messages.searchPage.formatLabel}>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: "pdf", label: messages.searchPage.formatPdf },
              { value: "docx", label: messages.searchPage.formatDocx },
              { value: "md", label: messages.searchPage.formatMd },
            ] as const
          ).map((option) => {
            const isActive = (query.format ?? "pdf") === option.value;
            return (
              <Link
                key={option.value}
                href={withParams({ format: option.value })}
                aria-current={isActive ? "page" : undefined}
                aria-pressed={isActive}
                className={cn(chipClass, isActive ? chipActive : chipIdle)}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </FilterSection>

      <Link
        href={searchPath({ q: query.q })}
        className="inline-flex min-h-11 items-center justify-center rounded-control border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        {messages.searchPage.clearFilters}
      </Link>

      <p className="sr-only">{formatNumberBn(examYears.length)}</p>
    </form>
  );
}
