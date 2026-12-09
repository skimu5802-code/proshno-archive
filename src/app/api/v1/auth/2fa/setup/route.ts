import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { setupTwoFactor } from "@/server/services/two-factor-service";

/** Shows the secret, QR and recovery codes exactly once. */
export async function POST() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/auth/2fa/setup");
    return apiSuccess(await setupTwoFactor(token));
  } catch (error) {
    return apiError(error);
  }
}
