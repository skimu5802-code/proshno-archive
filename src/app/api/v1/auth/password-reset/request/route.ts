import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { requestPasswordReset } from "@/server/services/auth-service";
import { forgotPasswordSchema } from "@/server/validators/auth";
import { messages } from "@/lib/messages";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    await requestPasswordReset(parsed.data.email);
    return apiSuccess({ message: messages.auth.passwordResetSent });
  } catch (error) {
    return apiError(error);
  }
}
