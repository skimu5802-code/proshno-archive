import { cookies } from "next/headers";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { login, requireRouteAccess } from "@/server/services/auth-service";
import { loginSchema } from "@/server/validators/auth";

export async function POST(request: Request) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "POST",
      "/api/v1/auth/login",
    );
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    const result = await login(parsed.data);
    const store = await cookies();
    store.set("session", result.token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      expires: result.expiresAt,
    });
    return apiSuccess({
      message: result.requiresTwoFactor ? messages.auth.twoFactorRequired : messages.auth.loginDone,
      user: result.user,
    });
  } catch (error) {
    return apiError(error);
  }
}
