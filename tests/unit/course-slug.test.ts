import { describe, expect, it } from "vitest";
import { courseSlugFromCode, courseSlugToNormalizedCode } from "@/lib/course-code";
import {
  canonicalCourseSlug,
  coursePath,
  departmentPath,
  isCanonicalCourseSlug,
  loginPath,
  normalizedCodeFromCourseSlug,
  programYearPath,
  questionPath,
} from "@/lib/routes";

describe("course slug from normalized code", () => {
  it("builds the canonical slug from any spelling of a code", () => {
    expect(courseSlugFromCode("ECO 101")).toBe("eco-101");
    expect(courseSlugFromCode("eco-101")).toBe("eco-101");
    expect(courseSlugFromCode("ECO101")).toBe("eco-101");
    expect(courseSlugFromCode("acc_ 201")).toBe("acc201");
    expect(courseSlugFromCode("  MGT.101 ")).toBe("mgt101");
  });

  it("round-trips slug -> normalized code", () => {
    for (const code of ["ECO 101", "ACC 201", "MGT101", "CSE 3101"]) {
      const slug = courseSlugFromCode(code);
      const normalized = courseSlugToNormalizedCode(slug);
      expect(normalized).toBe(code.replace(/[\s\-_.]+/g, "").toUpperCase());
      expect(courseSlugFromCode(normalized)).toBe(slug);
    }
  });

  it("rejects slugs that cannot be a course code", () => {
    expect(courseSlugToNormalizedCode("")).toBe("");
    expect(courseSlugToNormalizedCode("বাংলা")).toBe("");
    expect(courseSlugToNormalizedCode("!!!")).toBe("");
  });

  it("treats only the canonical spelling as canonical", () => {
    expect(isCanonicalCourseSlug("eco-101", "ECO 101")).toBe(true);
    expect(isCanonicalCourseSlug("eco101", "ECO 101")).toBe(false);
    expect(canonicalCourseSlug("ECO 101")).toBe("eco-101");
    expect(normalizedCodeFromCourseSlug("eco-101")).toBe("ECO101");
  });
});

describe("route builders", () => {
  it("builds department and program-year paths with shareable query state", () => {
    expect(departmentPath("economics")).toBe("/department/economics");
    expect(departmentPath("economics", "honours")).toBe("/department/economics?program=honours");
    expect(programYearPath("economics", "honours", 1)).toBe("/department/economics/honours/1");
    expect(
      programYearPath("economics", "honours", 1, {
        q: "eco",
        semester: 2,
        sort: "questions",
        page: 3,
      }),
    ).toBe("/department/economics/honours/1?q=eco&semester=2&sort=questions&page=3");
    expect(programYearPath("economics", "honours", 1, { sort: "code", page: 1 })).toBe(
      "/department/economics/honours/1",
    );
  });

  it("builds course and question paths", () => {
    expect(coursePath("ECO 101")).toBe("/course/eco-101");
    expect(coursePath("ECO 101", 2024)).toBe("/course/eco-101?year=2024");
    expect(questionPath("eco-101-2024")).toBe("/question/eco-101-2024");
  });

  it("only keeps same-site next paths for login", () => {
    expect(loginPath("/question/eco-101-2024")).toBe("/login?next=%2Fquestion%2Feco-101-2024");
    expect(loginPath("https://evil.example/phish")).toBe("/login?next=%2F");
    expect(loginPath("//evil.example/phish")).toBe("/login?next=%2F");
  });
});
