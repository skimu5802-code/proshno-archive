import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { messages } from "@/lib/messages";
import { NotFoundError } from "@/server/errors/app-error";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  getManagerForAdmin,
  setManagerDepartmentsForAdmin,
} from "@/server/services/manager-service";

function parseId(value: string): bigint {
  if (!/^\d+$/.test(value)) {
    throw new NotFoundError(messages.adminUsers.notFound);
  }
  return BigInt(value);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/managers/[id]");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    return apiSuccess(await getManagerForAdmin(session, parseId(id)));
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "PUT", "/api/v1/admin/managers/[id]/departments");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    const body: unknown = await request.json();
    return apiSuccess(await setManagerDepartmentsForAdmin(session, parseId(id), body));
  } catch (error) {
    return apiError(error);
  }
}
