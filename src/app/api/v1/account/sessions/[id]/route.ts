import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { revokeAccountSession } from "@/server/services/account-service";
import { messages } from "@/lib/messages";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "DELETE", "/api/v1/account/sessions/[id]");
    const { id } = await params;
    await revokeAccountSession(token, id);
    return apiSuccess({ message: messages.accountTabs.sessionRevoked });
  } catch (error) {
    return apiError(error);
  }
}
