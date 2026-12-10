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
