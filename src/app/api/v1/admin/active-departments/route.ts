import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { listActiveDepartmentsForAdmin } from "@/server/services/course-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/active-departments");
    const session = await requireAdminAreaSession(token);
    return apiSuccess(await listActiveDepartmentsForAdmin(session));
  } catch (error) {
    return apiError(error);
  }
}
