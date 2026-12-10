import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-redirect";

describe("safeNextPath", () => {
  it("accepts same-site relative paths with query and hash", () => {
    expect(safeNextPath("/account")).toBe("/account");
    expect(safeNextPath("/course/eco-101?year=2#top")).toBe("/course/eco-101?year=2#top");
    expect(safeNextPath("/")).toBe("/");
  });

  it("rejects external, protocol-relative and non-path values", () => {
    for (const value of [
      "https://evil.example/path",
      "http://evil.example",
      "//evil.example/path",
      "/\\evil.example",
      "javascript:alert(1)",
      "account",
      "",
    ]) {
      expect(safeNextPath(value), value).toBeNull();
    }
  });

  it("rejects encoded slashes, backslashes and control characters", () => {
    for (const value of ["/%2f%2fevil.example", "/%5Cevil", "/account\nhttps://evil.example"]) {
      expect(safeNextPath(value), value).toBeNull();
    }
  });

  it("rejects arrays and missing values", () => {
    expect(safeNextPath(["/account", "/login"])).toBeNull();
    expect(safeNextPath(undefined)).toBeNull();
  });
});
