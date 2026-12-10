import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { listAccountSessions } from "@/server/services/account-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/account/sessions");
    return apiSuccess(await listAccountSessions(token));
  } catch (error) {
    return apiError(error);
  }
}
