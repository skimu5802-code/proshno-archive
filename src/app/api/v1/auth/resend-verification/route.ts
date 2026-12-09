import { cookies } from "next/headers";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { requireRouteAccess, resendVerification } from "@/server/services/auth-service";
import { forgotPasswordSchema } from "@/server/validators/auth";

export async function POST(request: Request) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "POST",
      "/api/v1/auth/resend-verification",
    );
    const body: unknown = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    await resendVerification(parsed.data.email);
    return apiSuccess({ message: messages.auth.verificationResent });
  } catch (error) {
    return apiError(error);
  }
}
