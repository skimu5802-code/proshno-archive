import { OAuth2Client } from "google-auth-library";
import { getEnv } from "@/server/env";

export interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
}

export class GoogleOAuthAdapter {
  private client: OAuth2Client;

  constructor() {
    const env = getEnv();
    this.client = new OAuth2Client(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      `${env.APP_URL}/api/v1/auth/google/callback`,
    );
  }

  getAuthorizationUrl(state: string): string {
    return this.client.generateAuthUrl({
      access_type: "offline",
      scope: ["openid", "email", "profile"],
      state,
      prompt: "consent",
    });
  }

  async exchangeCodeForTokens(code: string): Promise<{ access_token: string; id_token: string }> {
    const { tokens } = await this.client.getToken(code);
    if (!tokens.access_token || !tokens.id_token) {
      throw new Error("Failed to obtain tokens from Google");
    }
    return { access_token: tokens.access_token, id_token: tokens.id_token };
  }

  async verifyIdToken(idToken: string): Promise<GoogleUserInfo> {
    const ticket = await this.client.verifyIdToken({
      idToken,
      audience: getEnv().GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      throw new Error("Invalid Google ID token payload");
    }
    return payload as GoogleUserInfo;
  }
}
