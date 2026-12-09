import { describe, expect, it } from "vitest";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { hasVerifiedEmail, isAccountActive } from "@/server/policies/auth-policy";

describe("auth crypto", () => {
  it("hashes tokens as SHA-256 hex and generates opaque tokens", () => {
    expect(hashToken("abc")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(generateToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  it("generates a non-sequential public id matching the DB rule", () => {
    expect(generatePublicId()).toMatch(/^[A-Z0-9]{6,16}$/);
  });
});

describe("auth policy", () => {
  it("requires an active, non-deleted account", () => {
    expect(isAccountActive({ isActive: true, deletedAt: null })).toBe(true);
    expect(isAccountActive({ isActive: false, deletedAt: null })).toBe(false);
    expect(isAccountActive({ isActive: true, deletedAt: new Date() })).toBe(false);
  });

  it("requires a verification timestamp", () => {
    expect(hasVerifiedEmail({ emailVerifiedAt: null })).toBe(false);
    expect(hasVerifiedEmail({ emailVerifiedAt: new Date() })).toBe(true);
  });
});
