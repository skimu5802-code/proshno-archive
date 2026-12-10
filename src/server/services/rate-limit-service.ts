import { messages } from "@/lib/messages";
import { RATE_LIMITS, type RateLimitAction } from "@/server/config";
import { RateLimitError } from "@/server/errors/app-error";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

export function checkRateLimit(
  action: RateLimitAction,
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  const { limit, windowMs } = RATE_LIMITS[action];
  const bucketKey = `${action}:${key}`;
  const bucket = buckets.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfterMs: bucket.resetAt - now };
  }
  bucket.count++;
  return { allowed: true, retryAfterMs: 0 };
}

export function enforceRateLimit(action: RateLimitAction, key: string): void {
  if (!checkRateLimit(action, key).allowed) {
    throw new RateLimitError(messages.errors.rateLimited);
  }
}

/** Test-only helper to clear in-memory state between runs. */
export function clearRateLimits(): void {
  buckets.clear();
}
