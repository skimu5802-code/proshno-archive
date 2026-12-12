import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  listAuditFiltersForAdmin,
  listAuditLogsForAdmin,
} from "@/server/services/audit-service";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** GET: audit list or filter options. Super-admin only. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const session = await requireAdminAreaSession(token);

    if (url.pathname.endsWith("/filters")) {
      await requireRouteAccess(token, "GET", "/api/v1/admin/audit/filters");
      return apiSuccess(await listAuditFiltersForAdmin(session));
    }

    await requireRouteAccess(token, "GET", "/api/v1/admin/audit");
    const params = url.searchParams;
    const result = await listAuditLogsForAdmin(session, {
      actorId: params.get("actorId") ?? undefined,
      action: params.get("action") ?? undefined,
      entityType: params.get("entityType") ?? undefined,
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      page: parsePositiveInt(params.get("page"), 1),
      pageSize: Math.min(parsePositiveInt(params.get("pageSize"), 20), 100),
    });
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
