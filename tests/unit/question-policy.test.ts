import { describe, expect, it } from "vitest";
import { canManageQuestion, canPublishQuestion } from "@/server/policies/question-policy";

describe("canManageQuestion", () => {
  it("allows super admin to manage any question", () => {
    expect(canManageQuestion("super_admin", 1n, 2n)).toBe(true);
    expect(canManageQuestion("super_admin", 2n, 2n)).toBe(true);
  });

  it("allows a manager to manage only their own questions", () => {
    expect(canManageQuestion("content_manager", 2n, 2n)).toBe(true);
    expect(canManageQuestion("content_manager", 1n, 2n)).toBe(false);
  });

  it("denies students", () => {
    expect(canManageQuestion("student", 2n, 2n)).toBe(false);
  });
});

describe("canPublishQuestion", () => {
  it("allows only super admin to publish directly", () => {
    expect(canPublishQuestion("super_admin")).toBe(true);
    expect(canPublishQuestion("content_manager")).toBe(false);
    expect(canPublishQuestion("student")).toBe(false);
  });
});
