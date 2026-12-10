import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  createDepartmentForAdmin,
  listDepartmentsForAdmin,
} from "@/server/services/department-service";

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/departments");
    const session = await requireAdminAreaSession(token);
    const search = new URL(request.url).searchParams.get("search") ?? "";
    return apiSuccess(await listDepartmentsForAdmin(session, search));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/departments");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    return apiSuccess(await createDepartmentForAdmin(session, body), 201);
  } catch (error) {
    return apiError(error);
  }
}
