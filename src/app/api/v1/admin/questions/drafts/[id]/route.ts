import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  getDraftForAdmin,
  updateDraftForAdmin,
} from "@/server/services/question-upload-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/questions/drafts/[id]");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    return apiSuccess(await getDraftForAdmin(session, BigInt(id)));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "PATCH", "/api/v1/admin/questions/drafts/[id]");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    const body: unknown = await request.json();
    return apiSuccess(await updateDraftForAdmin(session, BigInt(id), body));
  } catch (error) {
    return apiError(error);
  }
}
