import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import * as departments from "@/server/repositories/department-repository";

export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/account/departments");
    return apiSuccess(await departments.listActiveDepartments());
  } catch (error) {
    return apiError(error);
  }
}
