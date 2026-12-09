import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { requireRouteAccess, signup } from "@/server/services/auth-service";
import { signupSchema } from "@/server/validators/auth";
import { messages } from "@/lib/messages";

export async function POST(request: Request) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "POST",
      "/api/v1/auth/signup",
    );
    const body: unknown = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    await signup(parsed.data);
    return apiSuccess({ message: messages.auth.signupDone }, 201);
  } catch (error) {
    return apiError(error);
  }
}
