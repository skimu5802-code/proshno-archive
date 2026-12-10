import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { createDraftForAdmin } from "@/server/services/question-upload-service";

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/questions/drafts");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    return apiSuccess(await createDraftForAdmin(session, body), 201);
  } catch (error) {
    return apiError(error);
  }
}
