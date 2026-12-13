import { Readable } from "node:stream";
import { cookies } from "next/headers";
import { apiError } from "@/server/api-response";
import { getSessionUserForDownload } from "@/server/services/auth-service";
import { fulfillDownload } from "@/server/services/download-service";
import { UnauthorizedError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const sessionToken = (await cookies()).get("session")?.value;
    const user = await getSessionUserForDownload(sessionToken);
    if (!user) {
      throw new UnauthorizedError(messages.errors.unauthorized);
    }
    const fulfilled = await fulfillDownload(user, token);

    const headers = new Headers({
      "Content-Type": fulfilled.contentType,
      "Content-Disposition": fulfilled.contentDisposition,
      "Cache-Control": "private, no-store",
    });

    if (fulfilled.body instanceof Readable) {
      const webStream = Readable.toWeb(fulfilled.body) as ReadableStream<Uint8Array>;
      return new Response(webStream, { status: 200, headers });
    }
    return new Response(fulfilled.body as BodyInit, { status: 200, headers });
  } catch (error) {
    return apiError(error);
  }
}
