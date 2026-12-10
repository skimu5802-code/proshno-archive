import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { UnauthorizedError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";
import { getSessionUser } from "@/server/services/auth-service";

export async function GET() {
  try {
    const store = await cookies();
    const user = await getSessionUser(store.get("session")?.value);
    if (!user) {
      throw new UnauthorizedError(messages.errors.unauthorized);
    }
    return apiSuccess({ user });
  } catch (error) {
    return apiError(error);
  }
}
