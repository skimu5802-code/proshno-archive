import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  createFacultyForAdmin,
  listFacultiesForAdmin,
} from "@/server/services/department-service";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/faculties");
    const session = await requireAdminAreaSession(token);
    return apiSuccess(await listFacultiesForAdmin(session));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/faculties");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    return apiSuccess(await createFacultyForAdmin(session, body), 201);
  } catch (error) {
    return apiError(error);
  }
}
