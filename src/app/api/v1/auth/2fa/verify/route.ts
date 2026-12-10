import { cookies } from "next/headers";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { requireRouteAccess } from "@/server/services/auth-service";
import { verifyTwoFactor } from "@/server/services/two-factor-service";
import { twoFactorCodeSchema } from "@/server/validators/admin";

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/auth/2fa/verify");
    const body: unknown = await request.json();
    const parsed = twoFactorCodeSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    await verifyTwoFactor(token, parsed.data.code);
    return apiSuccess({ message: messages.auth.twoFactorDone });
  } catch (error) {
    return apiError(error);
  }
}
