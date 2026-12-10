const bnNumber = new Intl.NumberFormat("bn-BD");

/** Bengali digits for running text, e.g. 12 -> "১২". */
export function formatNumberBn(value: number): string {
  return bnNumber.format(value);
}

const YEAR_ORDINALS_BN = ["", "১ম", "২য়", "৩য়", "৪র্থ"] as const;

/** Academic year ordinal, e.g. 1 -> "১ম বর্ষ". Falls back to the Bengali number. */
export function formatYearBn(year: number): string {
  const ordinal = YEAR_ORDINALS_BN[year];
  return ordinal ? `${ordinal} বর্ষ` : `${bnNumber.format(year)} বর্ষ`;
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

const bnDate = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium" });

/** Bengali medium date, e.g. "১০ ডিসেম্বর, ২০২৬". */
export function formatDateBn(date: Date): string {
  return bnDate.format(date);
}
