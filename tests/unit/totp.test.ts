import { describe, expect, it } from "vitest";
import { buildTotpUri, generateTotpCode, generateTotpSecret, verifyTotpCode } from "@/lib/totp";

// RFC 6238 test secret for "12345678901234567890"; at T=59s the 8-digit code is 94287082.
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("TOTP", () => {
  it("matches the RFC 6238 vector at 59 seconds", () => {
    expect(generateTotpCode(RFC_SECRET, 59_000)).toBe("287082");
    expect(verifyTotpCode(RFC_SECRET, "287082", 59_000)).toBe(true);
  });

  it("accepts codes from the previous and next 30-second window", () => {
    expect(verifyTotpCode(RFC_SECRET, generateTotpCode(RFC_SECRET, 1_000), 31_000)).toBe(true);
    expect(verifyTotpCode(RFC_SECRET, generateTotpCode(RFC_SECRET, 59_000), 31_000)).toBe(true);
  });

  it("rejects wrong, malformed and empty codes", () => {
    expect(verifyTotpCode(RFC_SECRET, "000000", 59_000)).toBe(false);
    expect(verifyTotpCode(RFC_SECRET, "12345", 59_000)).toBe(false);
    expect(verifyTotpCode(RFC_SECRET, "abcdef", 59_000)).toBe(false);
  });

  it("generates a base32 secret and an otpauth URI", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    const uri = buildTotpUri(secret, "admin@test.local", "proshnoarchive.com");
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain(encodeURIComponent("admin@test.local"));
    expect(uri).toContain("secret=");
  });
});
