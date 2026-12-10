import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { UnauthorizedError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";
import { requireRouteAccess } from "@/server/services/auth-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    const user = await requireRouteAccess(token, "GET", "/api/v1/auth/me");
    if (!user) {
      throw new UnauthorizedError(messages.errors.unauthorized);
    }
    return apiSuccess({ user });
  } catch (error) {
    return apiError(error);
  }
}
