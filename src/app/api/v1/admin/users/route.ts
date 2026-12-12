import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  createManagerForAdmin,
  listUsersForAdmin,
} from "@/server/services/user-admin-service";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** GET: user list. POST: create manager. Both super-admin only. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/users");
    const session = await requireAdminAreaSession(token);
    const params = new URL(request.url).searchParams;
    const result = await listUsersForAdmin(session, {
      search: params.get("search") ?? undefined,
      role: params.get("role") ?? undefined,
      verified: params.get("verified") ?? undefined,
      active: params.get("active") ?? undefined,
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
    await requireRouteAccess(token, "POST", "/api/v1/admin/users");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    return apiSuccess(await createManagerForAdmin(session, body), 201);
  } catch (error) {
    return apiError(error);
  }
}
