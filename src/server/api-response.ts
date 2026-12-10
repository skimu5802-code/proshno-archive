import { messages } from "@/lib/messages";
import { AppError } from "@/server/errors/app-error";

export function apiSuccess<T>(data: T, status = 200): Response {
  return Response.json({ data }, { status });
}

export function apiError(error: unknown): Response {
  if (error instanceof AppError) {
    return Response.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status },
    );
  }
  return Response.json(
    { error: { code: "INTERNAL", message: messages.errors.internal } },
    { status: 500 },
  );
}
