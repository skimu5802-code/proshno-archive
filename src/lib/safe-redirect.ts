const BASE = "http://same-site.local";

/** Only same-site relative paths starting with a single `/` are accepted. */
export function safeNextPath(raw: string | string[] | undefined): string | null {
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  if (/[\\\u0000-\u001f\u007f]/.test(raw) || /%2f|%5c/i.test(raw)) {
    return null;
  }
  try {
    const parsed = new URL(raw, BASE);
    if (parsed.origin !== BASE) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}
