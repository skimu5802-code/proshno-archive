import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { getTwoFactorStatus } from "@/server/services/two-factor-service";

/** Current 2FA enrollment state for the settings panel. */
export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/auth/2fa/status");
    return apiSuccess(await getTwoFactorStatus(token));
  } catch (error) {
    return apiError(error);
  }
}
