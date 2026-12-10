import { apiError } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { generateToken, hashToken } from "@/lib/crypto";
import { getEnv } from "@/server/env";
import { GoogleOAuthAdapter } from "@/server/adapters/oauth/google-oauth-adapter";
import { cookies } from "next/headers";
import { messages } from "@/lib/messages";
import { requireRouteAccess } from "@/server/services/auth-service";
import { isGoogleLoginEnabled } from "@/server/services/settings-service";

const googleOAuth = new GoogleOAuthAdapter();

export async function GET() {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "GET",
      "/api/v1/auth/google",
    );
    if (!(await isGoogleLoginEnabled())) {
      throw new ValidationError(messages.auth.googleDisabled);
    }
    const env = getEnv();
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    const state = generateToken();
    const store = await cookies();
    store.set("oauth_state", hashToken(state), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
    const url = googleOAuth.getAuthorizationUrl(state);
    return Response.redirect(url);
  } catch (error) {
    return apiError(error);
  }
}
