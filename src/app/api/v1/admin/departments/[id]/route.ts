import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  deleteDepartmentForAdmin,
  setDepartmentActiveForAdmin,
  updateDepartmentForAdmin,
} from "@/server/services/department-service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "PATCH", "/api/v1/admin/departments/[id]");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    const body: unknown = await request.json();
    const record = body as { isActive?: unknown };
    const isActiveOnly =
      record !== null &&
      typeof record === "object" &&
      Object.keys(record).length === 1 &&
      "isActive" in record;
    const result = isActiveOnly
      ? await setDepartmentActiveForAdmin(session, BigInt(id), body)
      : await updateDepartmentForAdmin(session, BigInt(id), body);
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "DELETE", "/api/v1/admin/departments/[id]");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    return apiSuccess(await deleteDepartmentForAdmin(session, BigInt(id)));
  } catch (error) {
    return apiError(error);
  }
}
