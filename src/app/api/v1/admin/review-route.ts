import { cookies } from "next/headers";
import { Readable } from "node:stream";
import { apiError, apiSuccess } from "@/server/api-response";
import { getStorageAdapter } from "@/server/adapters/storage/local-storage-adapter";
import { NotFoundError } from "@/server/errors/app-error";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  approveQuestionForAdmin,
  getReviewQuestionForAdmin,
  listReviewQueueForAdmin,
  rejectQuestionForAdmin,
  unpublishQuestionForAdmin,
} from "@/server/services/review-service";
import * as questions from "@/server/repositories/question-repository";
import { messages } from "@/lib/messages";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseId(value: string): bigint {
  if (!/^\d+$/.test(value)) {
    throw new NotFoundError(messages.adminUpload.notFound);
  }
  return BigInt(value);
}

/** GET queue. POST approve/reject/unpublish via ?action=. GET preview via ?preview=format. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const idParam = url.searchParams.get("id");
    const previewFormat = url.searchParams.get("preview");

    if (idParam && previewFormat) {
      await requireRouteAccess(token, "GET", "/api/v1/admin/review/[id]/preview");
      const session = await requireAdminAreaSession(token);
      if (session.user.role !== "super_admin") {
        throw new NotFoundError(messages.adminUpload.notFound);
      }
      const question = await questions.findQuestionById(parseId(idParam));
      if (!question) {
        throw new NotFoundError(messages.adminUpload.notFound);
      }
      const file = question.questionFiles.find((f) => f.format === previewFormat);
      if (!file) {
        throw new NotFoundError(messages.adminUpload.fileNotFound);
      }
      const stream = await getStorageAdapter().getStream(file.storageKey);
      const webStream = Readable.toWeb(stream) as ReadableStream;
      return new Response(webStream, {
        headers: {
          "Content-Type": file.mimeType,
          "Cache-Control": "private, no-store",
          "Content-Disposition": "inline",
        },
      });
    }

    if (idParam) {
      await requireRouteAccess(token, "GET", "/api/v1/admin/review/[id]");
      const session = await requireAdminAreaSession(token);
      return apiSuccess(await getReviewQuestionForAdmin(session, parseId(idParam)));
    }

    await requireRouteAccess(token, "GET", "/api/v1/admin/review");
    const session = await requireAdminAreaSession(token);
    const result = await listReviewQueueForAdmin(
      session,
      parsePositiveInt(url.searchParams.get("page"), 1),
      Math.min(parsePositiveInt(url.searchParams.get("pageSize"), 20), 100),
    );
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const idParam = url.searchParams.get("id");
    const action = url.searchParams.get("action");
    if (!idParam || !action) {
      throw new NotFoundError(messages.adminUpload.notFound);
    }
    const id = parseId(idParam);

    if (action === "approve") {
      await requireRouteAccess(token, "POST", "/api/v1/admin/review/[id]/approve");
      const session = await requireAdminAreaSession(token);
      const body: unknown = await request.json().catch(() => ({}));
      return apiSuccess(await approveQuestionForAdmin(session, id, body));
    }
    if (action === "reject") {
      await requireRouteAccess(token, "POST", "/api/v1/admin/review/[id]/reject");
      const session = await requireAdminAreaSession(token);
      const body: unknown = await request.json();
      return apiSuccess(await rejectQuestionForAdmin(session, id, body));
    }
    if (action === "unpublish") {
      await requireRouteAccess(token, "POST", "/api/v1/admin/review/[id]/unpublish");
      const session = await requireAdminAreaSession(token);
      return apiSuccess(await unpublishQuestionForAdmin(session, id));
    }
    throw new NotFoundError(messages.adminUpload.notFound);
  } catch (error) {
    return apiError(error);
  }
}
