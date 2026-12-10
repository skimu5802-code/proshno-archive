import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { submitQuestionForAdmin } from "@/server/services/question-upload-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/questions/drafts/[id]/submit");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    const body: unknown = await request.json();
    return apiSuccess(await submitQuestionForAdmin(session, BigInt(id), body));
  } catch (error) {
    return apiError(error);
  }
}
