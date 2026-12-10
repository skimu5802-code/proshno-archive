import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireRouteAccess } from "@/server/services/auth-service";
import { changeAccountPassword } from "@/server/services/account-service";
import { messages } from "@/lib/messages";

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/account/change-password");
    const body: unknown = await request.json();
    await changeAccountPassword(token, body);
    return apiSuccess({ message: messages.accountTabs.passwordChanged });
  } catch (error) {
    return apiError(error);
  }
}
