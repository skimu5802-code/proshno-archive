import { courseSlugFromCode, courseSlugToNormalizedCode } from "@/lib/course-code";

const slugParam = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function safeDepartmentSlug(slug: string): string {
  return slugParam.test(slug) ? slug : encodeURIComponent(slug);
}

function toSearchParams(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/** `/department/[slug]` (+ optional `?program=`). */
export function departmentPath(slug: string, program?: string): string {
  return `/department/${safeDepartmentSlug(slug)}${toSearchParams({ program })}`;
}

/** `/department/[slug]/[program]/[year]` (+ optional search/semester/sort/page). */
export function programYearPath(
  departmentSlug: string,
  programSlug: string,
  year: number,
  params?: {
    q?: string;
    semester?: number;
    sort?: "code" | "questions";
    page?: number;
  },
): string {
  const query = toSearchParams({
    q: params?.q,
    semester: params?.semester,
    sort: params?.sort === "code" ? undefined : params?.sort,
    page: params && params.page && params.page > 1 ? params.page : undefined,
  });
  return `/department/${safeDepartmentSlug(departmentSlug)}/${safeDepartmentSlug(programSlug)}/${year}${query}`;
}

/** Canonical course slug for a display code, e.g. "ECO 101" -> "eco-101". */
export function canonicalCourseSlug(code: string): string {
  return courseSlugFromCode(code);
}

/** `/course/[code]` (+ optional `?year=`). Accepts a display code. */
export function coursePath(code: string, year?: number): string {
  return `/course/${canonicalCourseSlug(code)}${toSearchParams({ year })}`;
}

/** True when a URL course slug already equals the canonical slug of its code. */
export function isCanonicalCourseSlug(slug: string, code: string): boolean {
  return slug === canonicalCourseSlug(code);
}

/** Normalized code (DB `code_normalized`) for a URL slug, "" when invalid. */
export function normalizedCodeFromCourseSlug(slug: string): string {
  return courseSlugToNormalizedCode(slug);
}

/** `/question/[slug]`. */
export function questionPath(slug: string): string {
  return `/question/${encodeURIComponent(slug)}`;
}

/** `/login?next=<path>` — only same-site relative paths are kept. */
export function loginPath(next: string): string {
  const safe =
    next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
  return `/login?next=${encodeURIComponent(safe)}`;
}

/** POST endpoint that returns a single-use download URL. */
export function questionDownloadPath(slug: string): string {
  return `/api/v1/questions/${encodeURIComponent(slug)}/download`;
}

/** Single-use (30s) download URL returned by the POST above. */
export function downloadFilePath(token: string): string {
  return `/api/v1/downloads/${encodeURIComponent(token)}`;
}

export interface SearchPageParams {
  q?: string;
  dept?: string;
  program?: string;
  year?: number;
  exam?: number;
  format?: "pdf" | "docx" | "md";
  sort?: "relevance" | "new" | "downloads";
  page?: number;
}

/** `/search` with all filter state in the URL (shareable, crawlable). */
export function searchPath(params?: SearchPageParams): string {
  const query = toSearchParams({
    q: params?.q,
    dept: params?.dept,
    program: params?.program,
    year: params?.year,
    exam: params?.exam,
    format: params?.format === "pdf" ? undefined : params?.format,
    sort: params?.sort === "relevance" ? undefined : params?.sort,
    page: params && params.page && params.page > 1 ? params.page : undefined,
  });
  return `/search${query}`;
}
