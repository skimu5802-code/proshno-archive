import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminSession, requireRouteAccess } from "@/server/services/auth-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/status");
    const admin = await requireAdminSession(token);
    return apiSuccess({ user: admin.user });
  } catch (error) {
    return apiError(error);
  }
}
