import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { getSessionUserForDownload } from "@/server/services/auth-service";
import { createDownloadUrl } from "@/server/services/download-service";
import { UnauthorizedError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const token = (await cookies()).get("session")?.value;
    const user = await getSessionUserForDownload(token);
    if (!user) {
      throw new UnauthorizedError(messages.errors.unauthorized);
    }
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }
    const issued = await createDownloadUrl(user, slug, body);
    return apiSuccess({
      url: issued.url,
      expiresInSeconds: issued.expiresInSeconds,
      format: issued.format,
      todayCount: issued.todayCount,
      dailyLimit: issued.dailyLimit,
    });
  } catch (error) {
    return apiError(error);
  }
}
