import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { createOfferingsForAllDepartmentsForAdmin } from "@/server/services/offering-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/courses/[id]/offerings/all-departments");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    const body: unknown = await request.json();
    return apiSuccess(
      await createOfferingsForAllDepartmentsForAdmin(session, BigInt(id), body),
      201,
    );
  } catch (error) {
    return apiError(error);
  }
}
