import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { findCourseByCodeForAdmin } from "@/server/services/course-service";

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/courses/by-code");
    const session = await requireAdminAreaSession(token);
    const code = new URL(request.url).searchParams.get("code") ?? "";
    return apiSuccess(await findCourseByCodeForAdmin(session, code));
  } catch (error) {
    return apiError(error);
  }
}
