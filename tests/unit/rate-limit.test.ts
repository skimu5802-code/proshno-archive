import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, clearRateLimits } from "@/server/services/rate-limit-service";
import { RATE_LIMITS } from "@/server/config";

describe("rate limit service", () => {
  beforeEach(() => {
    clearRateLimits();
  });

  it("allows requests within limit", () => {
    const { limit } = RATE_LIMITS.login;
    for (let i = 0; i < limit; i++) {
      const result = checkRateLimit("login", "test@example.com");
      expect(result.allowed).toBe(true);
    }
  });

  it("blocks requests exceeding limit", () => {
    const { limit } = RATE_LIMITS.login;
    for (let i = 0; i < limit; i++) {
      checkRateLimit("login", "test@example.com");
    }
    const result = checkRateLimit("login", "test@example.com");
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBeGreaterThan(0);
  });

  it("separates buckets by action and key", () => {
    const { limit } = RATE_LIMITS.login;
    for (let i = 0; i < limit; i++) {
      checkRateLimit("login", "a@test.com");
    }
    expect(checkRateLimit("login", "a@test.com").allowed).toBe(false);

    expect(checkRateLimit("login", "b@test.com").allowed).toBe(true);
    expect(checkRateLimit("signup", "a@test.com").allowed).toBe(true);
  });

  it("resets after window expires", () => {
    const { limit, windowMs } = RATE_LIMITS.login;
    for (let i = 0; i < limit; i++) {
      checkRateLimit("login", "test@example.com");
    }
    expect(checkRateLimit("login", "test@example.com").allowed).toBe(false);

    const future = Date.now() + windowMs + 100;
    expect(checkRateLimit("login", "test@example.com", future).allowed).toBe(true);
  });
});
