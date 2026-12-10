import { describe, expect, it } from "vitest";
import { normalizeCourseCode, slugify } from "@/server/validators/course-code";

describe("normalizeCourseCode", () => {
  it("mirrors upper(regexp_replace(code, '[\\s\\-_.]+', '', 'g'))", () => {
    expect(normalizeCourseCode("ECO 101")).toBe("ECO101");
    expect(normalizeCourseCode("eco-101")).toBe("ECO101");
    expect(normalizeCourseCode("ECO101")).toBe("ECO101");
    expect(normalizeCourseCode("acc_ 201")).toBe("ACC201");
    expect(normalizeCourseCode("  mgt.101 ")).toBe("MGT101");
  });
});

describe("slugify", () => {
  it("produces lowercase hyphenated slugs", () => {
    expect(slugify("Accounting & Finance")).toBe("accounting-finance");
    expect(slugify("  Computer Science  ")).toBe("computer-science");
    expect(slugify("Life & Earth Science")).toBe("life-earth-science");
  });
});
