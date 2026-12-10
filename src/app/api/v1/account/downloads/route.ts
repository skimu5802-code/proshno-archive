import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { getDownloadHistory } from "@/server/services/account-service";

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/account/downloads");
    const page = new URL(request.url).searchParams.get("page") ?? undefined;
    return apiSuccess(await getDownloadHistory(token, { page }));
  } catch (error) {
    return apiError(error);
  }
}
