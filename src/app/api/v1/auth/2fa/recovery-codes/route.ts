import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { regenerateRecoveryCodes } from "@/server/services/two-factor-service";

/** Regenerates 2FA recovery codes for the signed-in super admin (POST). */
export async function POST() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/auth/2fa/recovery-codes");
    const result = await regenerateRecoveryCodes(token);
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
