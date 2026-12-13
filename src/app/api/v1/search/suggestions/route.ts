import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { getSearchSuggestions } from "@/server/services/search-service";

export async function GET(request: Request) {
  try {
    await requireRouteAccess(undefined, "GET", "/api/v1/search/suggestions");
    const query = new URL(request.url).searchParams.get("q") ?? "";
    const data = await getSearchSuggestions({ q: query });
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
