import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { NotFoundError, ValidationError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  bulkQuestionActionForAdmin,
  listQuestionsForAdmin,
  type BulkQuestionAction,
} from "@/server/services/question-upload-service";

const QUESTION_STATUSES = ["draft", "in_review", "published", "rejected", "unpublished"] as const;

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseIdParam(value: string | null): bigint | undefined {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }
  return BigInt(value);
}

/** GET list. POST bulk action via ?action=submit_for_review|approve|unpublish. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/questions");
    const session = await requireAdminAreaSession(token);
    const params = new URL(request.url).searchParams;

    const statusParam = params.get("status");
    const statuses = statusParam
      ? statusParam
          .split(",")
          .map((value) => value.trim())
          .filter((value): value is (typeof QUESTION_STATUSES)[number] =>
            (QUESTION_STATUSES as readonly string[]).includes(value),
          )
      : undefined;

    const examYearParam = params.get("examYear");
    const examYear = examYearParam ? parsePositiveInt(examYearParam, 0) || undefined : undefined;

    const result = await listQuestionsForAdmin(session, {
      search: params.get("search") ?? "",
      statuses,
      departmentId: parseIdParam(params.get("departmentId")),
      programId: parseIdParam(params.get("programId")),
      examYear,
      uploaderId: parseIdParam(params.get("uploaderId")),
      courseId: parseIdParam(params.get("courseId")),
      page: parsePositiveInt(params.get("page"), 1),
      pageSize: Math.min(parsePositiveInt(params.get("pageSize"), 20), 100),
    });
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    const url = new URL(request.url);
    const action = url.searchParams.get("action") as BulkQuestionAction | null;
    if (action !== "submit_for_review" && action !== "approve" && action !== "unpublish") {
      throw new NotFoundError(messages.adminUpload.notFound);
    }
    await requireRouteAccess(token, "POST", "/api/v1/admin/questions/bulk");
    const session = await requireAdminAreaSession(token);

    const body: unknown = await request.json().catch(() => null);
    const idsRaw =
      body && typeof body === "object" && "ids" in body
        ? (body as { ids?: unknown }).ids
        : undefined;
    if (!Array.isArray(idsRaw) || idsRaw.length === 0 || idsRaw.length > 100) {
      throw new ValidationError(messages.errors.invalidInput);
    }
    const ids: bigint[] = [];
    for (const value of idsRaw) {
      if (typeof value !== "string" || !/^\d+$/.test(value)) {
        throw new ValidationError(messages.errors.invalidInput);
      }
      ids.push(BigInt(value));
    }

    return apiSuccess(await bulkQuestionActionForAdmin(session, ids, action));
  } catch (error) {
    return apiError(error);
  }
}
