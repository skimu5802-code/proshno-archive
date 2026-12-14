import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import {
  requireAdminAreaSession,
  requireRouteAccess,
} from "@/server/services/auth-service";
import { listTakedownRequestsForAdmin } from "@/server/services/takedown-service";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** GET: takedown/report requests list. Super-admin only (policy + service). */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const session = await requireAdminAreaSession(token);
    await requireRouteAccess(token, "GET", "/api/v1/admin/takedown-requests");

    const params = new URL(request.url).searchParams;
    const result = await listTakedownRequestsForAdmin(session, {
      status: params.get("status"),
      page: parsePositiveInt(params.get("page"), 1),
      pageSize: parsePositiveInt(params.get("pageSize"), 20),
    });
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
