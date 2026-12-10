import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { apiError } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { hashToken } from "@/lib/crypto";
import { getEnv } from "@/server/env";
import { GoogleOAuthAdapter } from "@/server/adapters/oauth/google-oauth-adapter";
import { loginWithGoogle, requireRouteAccess } from "@/server/services/auth-service";
import { messages } from "@/lib/messages";
import { isGoogleLoginEnabled } from "@/server/services/settings-service";

const googleOAuth = new GoogleOAuthAdapter();

export async function GET(request: NextRequest) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "GET",
      "/api/v1/auth/google/callback",
    );
    if (!(await isGoogleLoginEnabled())) {
      throw new ValidationError(messages.auth.googleDisabled);
    }
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const storedState = (await cookies()).get("oauth_state")?.value;

    if (!code || !state || !storedState || storedState !== hashToken(state)) {
      throw new ValidationError(messages.errors.invalidToken);
    }

    (await cookies()).delete("oauth_state");

    const { id_token } = await googleOAuth.exchangeCodeForTokens(code);
    const googleUser = await googleOAuth.verifyIdToken(id_token);

    if (!googleUser.email_verified) {
      throw new ValidationError(messages.auth.googleEmailNotVerified);
    }

    const result = await loginWithGoogle({
      email: googleUser.email,
      name: googleUser.name,
      googleSub: googleUser.sub,
      picture: googleUser.picture,
    });

    const store = await cookies();
    store.set("session", result.token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      expires: result.expiresAt,
    });

    return Response.redirect(`${getEnv().APP_URL}/account`);
  } catch (error) {
    return apiError(error);
  }
}
