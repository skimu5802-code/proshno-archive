import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { messages } from "@/lib/messages";
import { NotFoundError } from "@/server/errors/app-error";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  changeUserRoleForAdmin,
  getUserForAdmin,
  revokeUserSessionsForAdmin,
  setUserActiveForAdmin,
} from "@/server/services/user-admin-service";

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
    await requireRouteAccess(token, "GET", "/api/v1/admin/users/[id]");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    return apiSuccess(await getUserForAdmin(session, parseId(id)));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const { id } = await params;
    const userId = parseId(id);

    if (url.pathname.endsWith("/active")) {
      await requireRouteAccess(token, "PATCH", "/api/v1/admin/users/[id]/active");
      const session = await requireAdminAreaSession(token);
      const body: unknown = await request.json();
      return apiSuccess(await setUserActiveForAdmin(session, userId, body));
    }

    if (url.pathname.endsWith("/role")) {
      await requireRouteAccess(token, "PATCH", "/api/v1/admin/users/[id]/role");
      const session = await requireAdminAreaSession(token);
      const body: unknown = await request.json();
      return apiSuccess(await changeUserRoleForAdmin(session, userId, body));
    }

    throw new NotFoundError(messages.adminUsers.notFound);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/users/[id]/revoke-sessions");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;
    return apiSuccess(await revokeUserSessionsForAdmin(session, parseId(id)));
  } catch (error) {
    return apiError(error);
  }
}
