import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import {
  requireAdminAreaSession,
  requireRouteAccess,
} from "@/server/services/auth-service";
import { resolveTakedownRequest } from "@/server/services/takedown-service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const token = (await cookies()).get("session")?.value;
    const session = await requireAdminAreaSession(token);
    await requireRouteAccess(
      token,
      "POST",
      "/api/v1/admin/takedown-requests/[id]/resolve",
    );
    const result = await resolveTakedownRequest(session, id, "resolved");
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
