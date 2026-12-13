import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { requireRouteAccess, verifyEmail } from "@/server/services/auth-service";
import { tokenSchema } from "@/server/validators/auth";

export async function GET(request: NextRequest) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "GET",
      "/api/v1/auth/verify-email",
    );
    const parsed = tokenSchema.safeParse({
      token: request.nextUrl.searchParams.get("token") ?? "",
    });
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidToken);
    }
    await verifyEmail(parsed.data.token);
    return apiSuccess({ message: messages.auth.verified });
  } catch (error) {
    return apiError(error);
  }
}
