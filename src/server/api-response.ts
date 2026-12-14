import { unstable_rethrow } from "next/navigation";
import { messages } from "@/lib/messages";
import { AppError } from "@/server/errors/app-error";

/** Prisma returns bigint ids and Decimal values; JSON.stringify cannot serialize them. */
function toJsonSafe(value: unknown): unknown {
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (
    value !== null &&
    typeof value === "object" &&
    "toFixed" in value &&
    typeof (value as { toFixed?: unknown }).toFixed === "function"
  ) {
    return (value as { toString(): string }).toString();
  }
  if (Array.isArray(value)) {
    return value.map(toJsonSafe);
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        toJsonSafe(entry),
      ]),
    );
  }
  return value;
}

export function apiSuccess<T>(data: T, status = 200): Response {
  return Response.json({ data: toJsonSafe(data) }, { status });
}

export function apiError(error: unknown): Response {
  unstable_rethrow(error);
  if (error instanceof AppError) {
    return Response.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status },
    );
  }
  console.error("Unhandled API error:", error);
  return Response.json(
    { error: { code: "INTERNAL", message: messages.errors.internal } },
    { status: 500 },
  );
}
