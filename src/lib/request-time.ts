import { io } from "next/cache";

/**
 * Marks the current render as request-time (dynamic) so that
 * Next.js does not attempt to prerender it. Call this at the
 * top of any server component, layout, or page wrapper that:
 * - reads cookies, headers, or searchParams
 * - accesses the database
 * - uses new Date(), Date.now(), Math.random(), crypto.randomUUID()
 * - calls services that do any of the above
 *
 * This uses the `io()` function from `next/cache` which is the
 * documented API for opting out of static prerendering in Next.js 16+.
 */
export function markRequestTime(): void {
  io();
}
