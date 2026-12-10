import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { getDevMailMessages } from "@/server/adapters/mail/dev-mail-adapter";
import { getEnv } from "@/server/env";
import { ValidationError } from "@/server/errors/app-error";
import { requireRouteAccess } from "@/server/services/auth-service";

const querySchema = z.object({ to: z.string().trim().email().optional() });

/** Development-only outbox for E2E. Returns 404 in production. */
export async function GET(request: NextRequest) {
  if (getEnv().NODE_ENV === "production") {
    return new Response(null, { status: 404 });
  }
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "GET",
      "/api/v1/dev/mail",
    );
    const parsed = querySchema.safeParse({
      to: request.nextUrl.searchParams.get("to") ?? undefined,
    });
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    return apiSuccess({ messages: getDevMailMessages(parsed.data.to) });
  } catch (error) {
    return apiError(error);
  }
}
