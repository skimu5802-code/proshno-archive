import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canAccessAdminWithPolicy,
  hasCompletedTwoFactor,
} from "@/server/policies/admin-policy";

const ENABLED = new Date("2026-01-01T00:00:00Z");

describe("admin access policy", () => {
  it("allows only a super admin whose 2FA is enrolled and completed for this session", () => {
    expect(canAccessAdmin("super_admin", ENABLED, ENABLED)).toBe(true);
    expect(canAccessAdmin("student", ENABLED, ENABLED)).toBe(false);
    expect(canAccessAdmin("content_manager", ENABLED, ENABLED)).toBe(false);
  });

  it("blocks a session that skipped the second step, even for a super admin", () => {
    expect(canAccessAdmin("super_admin", ENABLED, null)).toBe(false);
    expect(canAccessAdmin("super_admin", null, ENABLED)).toBe(false);
    expect(canAccessAdmin("super_admin", null, null)).toBe(false);
  });

  it("hasCompletedTwoFactor requires both flags", () => {
    expect(hasCompletedTwoFactor(ENABLED, ENABLED)).toBe(true);
    expect(hasCompletedTwoFactor(null, ENABLED)).toBe(false);
    expect(hasCompletedTwoFactor(ENABLED, null)).toBe(false);
  });

  it("skips the 2FA requirement while enforcement is off, but never the role check", () => {
    expect(canAccessAdminWithPolicy("super_admin", null, null, false)).toBe(true);
    expect(canAccessAdminWithPolicy("super_admin", null, null, true)).toBe(false);
    expect(canAccessAdminWithPolicy("super_admin", ENABLED, ENABLED, true)).toBe(true);
    expect(canAccessAdminWithPolicy("student", ENABLED, ENABLED, false)).toBe(false);
    expect(canAccessAdminWithPolicy("content_manager", null, null, false)).toBe(false);
  });
});
