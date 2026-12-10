import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { requireRouteAccess, resetPassword } from "@/server/services/auth-service";
import { resetPasswordSchema } from "@/server/validators/auth";
import { messages } from "@/lib/messages";

export async function POST(request: Request) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "POST",
      "/api/v1/auth/password-reset/confirm",
    );
    const body: unknown = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    await resetPassword(parsed.data.token, parsed.data.password);
    return apiSuccess({ message: messages.auth.passwordResetDone });
  } catch (error) {
    return apiError(error);
  }
}
