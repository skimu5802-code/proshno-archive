import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { revokeAllAccountSessions } from "@/server/services/account-service";
import { messages } from "@/lib/messages";

export async function POST() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/account/logout-all");
    await revokeAllAccountSessions(token);
    return apiSuccess({ message: messages.account.logout });
  } catch (error) {
    return apiError(error);
  }
}
