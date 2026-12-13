const bnNumber = new Intl.NumberFormat("bn-BD");

/** Bengali digits for running text, e.g. 12 -> "১২". */
export function formatNumberBn(value: number): string {
  return bnNumber.format(value);
}

const YEAR_ORDINALS_BN = ["", "১ম", "২য়", "৩য়", "৪র্থ"] as const;

/** Bengali ordinal suffix, e.g. 1 -> "১ম", 2 -> "২য়". Falls back to the Bengali number. */
export function formatOrdinalBn(value: number): string {
  const key = Math.trunc(value);
  const ordinal = YEAR_ORDINALS_BN[key];
  return ordinal ?? bnNumber.format(key);
}

/** Academic year ordinal, e.g. 1 -> "১ম বর্ষ". Falls back to the Bengali number. */
export function formatYearBn(year: number): string {
  return `${formatOrdinalBn(year)} বর্ষ`;
}

/** Human-readable file size, e.g. 2_100_000 -> "2.0 MB". */
export function formatBytes(bytes: number | bigint): string {
  const value = typeof bytes === "bigint" ? Number(bytes) : bytes;
  if (!Number.isFinite(value) || value < 0) {
    return "0 B";
  }
  if (value < 1024) {
    return `${Math.round(value)} B`;
  }
  const units = ["KB", "MB", "GB"] as const;
  let size = value / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Bengali digits to Latin, e.g. "ইসিও ১০১" -> "ইসিও 101". */
export function toLatinDigits(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => String(BENGALI_DIGITS.indexOf(digit)));
}

/**
 * Search normalization (UI_PLAN §6.1): trim, collapse whitespace, Bengali
 * digits to Latin, and strip `-_.` inside code-like tokens so `eco-101`,
 * `ECO101` and `ECO 101` all match the same course.
 */
export function normalizeQuery(value: string): string {
  const collapsed = toLatinDigits(value).trim().replace(/\s+/g, " ");
  return collapsed
    .split(" ")
    .map((token) => {
      const isCodeLike =
        /^[A-Za-z0-9\-_.]+$/.test(token) && /[A-Za-z]/.test(token) && /[0-9]/.test(token);
      return isCodeLike ? token.replace(/[-_.]+/g, "") : token;
    })
    .join(" ");
}

const bnDate = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium" });

/** Bengali medium date, e.g. "১০ ডিসেম্বর, ২০২৬". */
export function formatDateBn(date: Date): string {
  return bnDate.format(date);
}

const bnTime = new Intl.DateTimeFormat("bn-BD", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** Bengali short time, e.g. "রাত ১২:০০" / "সকাল ৬:৩০". */
export function formatTimeBn(date: Date): string {
  return bnTime.format(date);
}

/** Start of the local day (midnight) for a Date. */
export function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** Next local midnight — when the daily download limit resets. */
export function nextMidnight(date: Date): Date {
  const next = startOfDay(date);
  next.setDate(next.getDate() + 1);
  return next;
}
