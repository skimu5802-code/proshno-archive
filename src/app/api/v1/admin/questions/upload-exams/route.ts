import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { listRecentExamsForUpload } from "@/server/services/question-upload-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/questions/upload-exams");
    const session = await requireAdminAreaSession(token);
    return apiSuccess(await listRecentExamsForUpload(session));
  } catch (error) {
    return apiError(error);
  }
}
