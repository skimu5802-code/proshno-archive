import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  createCourseForAdmin,
  listCoursesForAdmin,
} from "@/server/services/course-service";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/courses");
    const session = await requireAdminAreaSession(token);
    const params = new URL(request.url).searchParams;

    const departmentId = params.get("departmentId");
    const programId = params.get("programId");
    const academicYear = params.get("academicYear");

    const result = await listCoursesForAdmin(session, {
      search: params.get("search") ?? "",
      departmentId: departmentId ? BigInt(departmentId) : undefined,
      programId: programId ? BigInt(programId) : undefined,
      academicYear: academicYear ? parsePositiveInt(academicYear, 0) || undefined : undefined,
      noOfferings: params.get("noOfferings") === "1",
      page: parsePositiveInt(params.get("page"), 1),
      pageSize: Math.min(parsePositiveInt(params.get("pageSize"), 20), 100),
    });
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/courses");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    return apiSuccess(await createCourseForAdmin(session, body), 201);
  } catch (error) {
    return apiError(error);
  }
}
