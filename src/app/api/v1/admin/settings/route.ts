import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { messages } from "@/lib/messages";
import { NotFoundError } from "@/server/errors/app-error";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  getSettingsForAdmin,
  updateDownloadSettingsForAdmin,
  updateGeneralSettingsForAdmin,
} from "@/server/services/settings-service";

/** GET: settings view. PATCH general/download groups. Super-admin only. */
export async function GET() {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/settings");
    const session = await requireAdminAreaSession(token);
    return apiSuccess(await getSettingsForAdmin(session));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();

    if (url.pathname.endsWith("/general")) {
      await requireRouteAccess(token, "PATCH", "/api/v1/admin/settings/general");
      return apiSuccess(await updateGeneralSettingsForAdmin(session, body));
    }
    if (url.pathname.endsWith("/download")) {
      await requireRouteAccess(token, "PATCH", "/api/v1/admin/settings/download");
      return apiSuccess(await updateDownloadSettingsForAdmin(session, body));
    }

    throw new NotFoundError(messages.errors.internal);
  } catch (error) {
    return apiError(error);
  }
}
