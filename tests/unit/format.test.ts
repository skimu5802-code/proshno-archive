import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatDateBn,
  formatNumberBn,
  formatOrdinalBn,
  formatYearBn,
} from "@/lib/format";

describe("format helpers", () => {
  it("formats numbers with Bengali digits", () => {
    expect(formatNumberBn(0)).toBe("০");
    expect(formatNumberBn(12)).toBe("১২");
    expect(formatNumberBn(2026)).toBe("২০২৬");
  });

  it("formats academic years as Bengali ordinals", () => {
    expect(formatYearBn(1)).toBe("১ম বর্ষ");
    expect(formatYearBn(2)).toBe("২য় বর্ষ");
    expect(formatYearBn(3)).toBe("৩য় বর্ষ");
    expect(formatYearBn(4)).toBe("৪র্থ বর্ষ");
    expect(formatYearBn(5)).toBe("৫ বর্ষ");
  });

  it("formats ordinals without the তম mistake", () => {
    expect(formatOrdinalBn(1)).toBe("১ম");
    expect(formatOrdinalBn(2)).toBe("২য়");
    expect(formatOrdinalBn(3)).toBe("৩য়");
    expect(formatOrdinalBn(4)).toBe("৪র্থ");
    expect(formatOrdinalBn(5)).toBe("৫");
    expect(formatYearBn(1)).not.toContain("তম");
    expect(formatYearBn(2)).not.toContain("তম বছর");
  });

  it("formats file sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(2_100_000)).toBe("2.0 MB");
    expect(formatBytes(1_500_000_000)).toBe("1.4 GB");
    expect(formatBytes(2048n)).toBe("2.0 KB");
  });

  it("formats dates in Bengali", () => {
    const formatted = formatDateBn(new Date("2026-12-10T12:00:00.000Z"));
    expect(formatted).toContain("২০২৬");
    expect(formatted).not.toContain("2026");
  });
});
