import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { getAccountProfile, updateAccountProfile } from "@/server/services/account-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/account/profile");
    return apiSuccess(await getAccountProfile(token));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "PATCH", "/api/v1/account/profile");
    const body: unknown = await request.json();
    return apiSuccess(await updateAccountProfile(token, body));
  } catch (error) {
    return apiError(error);
  }
}
