import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { departmentRowSchema } from "@/server/validators/department-import";

describe("parseCsv", () => {
  it("parses quoted fields, escaped quotes and CRLF", () => {
    expect(parseCsv('a,"b,c","d""e"\r\n1,2,3\r\n')).toEqual([
      ["a", "b,c", 'd"e'],
      ["1", "2", "3"],
    ]);
  });

  it("skips blank lines", () => {
    expect(parseCsv("a,b\n\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("departmentRowSchema", () => {
  const valid = {
    facultySlug: "science",
    code: "ECO",
    slug: "economics",
    nameBn: "অর্থনীতি",
    nameEn: "Economics",
    sortOrder: "18",
  };

  it("accepts a valid row and coerces sort_order", () => {
    expect(departmentRowSchema.parse(valid).sortOrder).toBe(18);
  });

  it("rejects an invalid code", () => {
    expect(departmentRowSchema.safeParse({ ...valid, code: "eco-101" }).success).toBe(false);
  });
});
