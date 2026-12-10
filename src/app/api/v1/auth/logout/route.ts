import { cookies } from "next/headers";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { logout, requireRouteAccess } from "@/server/services/auth-service";

export async function POST() {
  try {
    const store = await cookies();
    const token = store.get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/auth/logout");
    await logout(token);
    store.delete("session");
    return apiSuccess({ message: messages.auth.logoutDone });
  } catch (error) {
    return apiError(error);
  }
}
