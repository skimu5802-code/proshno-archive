import type { NextRequest } from "next/server";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { verifyEmail } from "@/server/services/auth-service";
import { tokenSchema } from "@/server/validators/auth";

export async function GET(request: NextRequest) {
  try {
    const parsed = tokenSchema.safeParse({ token: request.nextUrl.searchParams.get("token") ?? "" });
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidToken);
    }
    await verifyEmail(parsed.data.token);
    return apiSuccess({ message: messages.auth.verified });
  } catch (error) {
    return apiError(error);
  }
}
