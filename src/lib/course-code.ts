/**
 * Mirrors the DB generated column exactly:
 *   upper(regexp_replace(code, '[\s\-_.]+', '', 'g'))
 * (db/0001_init.sql). Keep in sync — the DB is the source of truth.
 * Single source for client and server so the preview and the server agree.
 */
export function normalizeCourseCode(code: string): string {
  return code.replace(/[\s\-_.]+/g, "").toUpperCase();
}

/** "Accounting & Finance" -> "accounting-finance". Matches the slug CHECK in db/0001_init.sql. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Course URL slug from a display code: "ECO 101" -> "eco-101".
 * Built from the normalized code so every spelling of the same course
 * produces the same URL.
 */
export function courseSlugFromCode(code: string): string {
  return slugify(normalizeCourseCode(code));
}

/**
 * Inverse of courseSlugFromCode: "eco-101" or "eco101" -> "ECO101".
 * Returns "" when the input cannot be a course code.
 */
export function courseSlugToNormalizedCode(slug: string): string {
  const normalized = normalizeCourseCode(slug.trim());
  return /^[A-Z0-9]+$/.test(normalized) ? normalized : "";
}
