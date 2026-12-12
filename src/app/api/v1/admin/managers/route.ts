import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  listManagerDepartmentsForAdmin,
  listManagersForAdmin,
} from "@/server/services/manager-service";

/** GET: manager list or department checklist data. Super-admin only. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const session = await requireAdminAreaSession(token);

    if (url.pathname.endsWith("/departments")) {
      await requireRouteAccess(token, "GET", "/api/v1/admin/managers/departments");
      return apiSuccess(await listManagerDepartmentsForAdmin(session));
    }

    await requireRouteAccess(token, "GET", "/api/v1/admin/managers");
    const search = url.searchParams.get("search") ?? "";
    return apiSuccess(await listManagersForAdmin(session, search));
  } catch (error) {
    return apiError(error);
  }
}
