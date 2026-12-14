import { cookies, headers } from "next/headers";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { createTakedownRequest } from "@/server/services/takedown-service";

function clientIp(headerList: Headers): string | undefined {
  const forwardedFor = headerList.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || undefined;
  }
  return headerList.get("x-real-ip") ?? undefined;
}

export async function POST(request: Request) {
  try {
    await requireRouteAccess(
      (await cookies()).get("session")?.value,
      "POST",
      "/api/v1/takedown",
    );
    const body: unknown = await request.json();
    await createTakedownRequest(body, clientIp(await headers()));
    return apiSuccess({ message: messages.takedown.successBody });
  } catch (error) {
    return apiError(error);
  }
}
