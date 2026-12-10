import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { searchCoursesForUpload } from "@/server/services/question-upload-service";

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/questions/upload-courses");
    const session = await requireAdminAreaSession(token);
    const params = new URL(request.url).searchParams;
    const limit = Math.min(Math.max(Number.parseInt(params.get("limit") ?? "20", 10) || 20, 1), 50);
    return apiSuccess(await searchCoursesForUpload(session, params.get("search") ?? "", limit));
  } catch (error) {
    return apiError(error);
  }
}
