import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { getDepartmentImpactForAdmin } from "@/server/services/department-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/departments/[id]/impact");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    return apiSuccess(await getDepartmentImpactForAdmin(session, BigInt(id)));
  } catch (error) {
    return apiError(error);
  }
}
