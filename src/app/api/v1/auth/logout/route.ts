import { cookies } from "next/headers";
import { messages } from "@/lib/messages";
import { apiError, apiSuccess } from "@/server/api-response";
import { logout } from "@/server/services/auth-service";

export async function POST() {
  try {
    const store = await cookies();
    await logout(store.get("session")?.value);
    store.delete("session");
    return apiSuccess({ message: messages.auth.logoutDone });
  } catch (error) {
    return apiError(error);
  }
}
