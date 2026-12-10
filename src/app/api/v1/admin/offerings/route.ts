import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  createOfferingsBulkForAdmin,
  getOfferingMatrixForAdmin,
} from "@/server/services/offering-service";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** GET: matrix read (A4). POST: bulk add (A4). Both super-admin only. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/offerings/matrix");
    const session = await requireAdminAreaSession(token);
    const params = new URL(request.url).searchParams;

    const facultyId = params.get("facultyId");
    const programId = params.get("programId");
    const academicYear = params.get("academicYear");

    const result = await getOfferingMatrixForAdmin(session, {
      facultyId: facultyId ? BigInt(facultyId) : undefined,
      programId: programId ? BigInt(programId) : undefined,
      academicYear: academicYear ? parsePositiveInt(academicYear, 0) || undefined : undefined,
      page: parsePositiveInt(params.get("page"), 1),
      pageSize: Math.min(parsePositiveInt(params.get("pageSize"), 25), 100),
    });
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/offerings/bulk");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    return apiSuccess(await createOfferingsBulkForAdmin(session, body), 201);
  } catch (error) {
    return apiError(error);
  }
}
