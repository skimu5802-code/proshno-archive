import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import {
  listImportJobsForAdmin,
  previewImportForAdmin,
  runImportForAdmin,
} from "@/server/services/import-service";

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function readCsvBody(request: Request): Promise<{
  type: unknown;
  fileName: unknown;
  csvText: string;
  byteLength: number;
}> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return { type: form.get("type"), fileName: null, csvText: "", byteLength: 0 };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    return {
      type: form.get("type"),
      fileName: file.name,
      csvText: buffer.toString("utf-8"),
      byteLength: buffer.byteLength,
    };
  }
  const body: unknown = await request.json();
  const record = (body ?? {}) as { type?: unknown; fileName?: unknown; csv?: unknown };
  const csvText = typeof record.csv === "string" ? record.csv : "";
  return {
    type: record.type,
    fileName: record.fileName,
    csvText,
    byteLength: new TextEncoder().encode(csvText).byteLength,
  };
}

/** GET: history. POST: run import. Both super-admin only. */
export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "GET", "/api/v1/admin/imports");
    const session = await requireAdminAreaSession(token);
    const params = new URL(request.url).searchParams;
    const result = await listImportJobsForAdmin(
      session,
      parsePositiveInt(params.get("page"), 1),
      Math.min(parsePositiveInt(params.get("pageSize"), 20), 100),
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
    const isPreview = url.searchParams.get("action") === "preview";
    await requireRouteAccess(
      token,
      "POST",
      isPreview ? "/api/v1/admin/imports/preview" : "/api/v1/admin/imports",
    );
    const session = await requireAdminAreaSession(token);
    const { type, fileName, csvText, byteLength } = await readCsvBody(request);
    if (isPreview) {
      return apiSuccess(await previewImportForAdmin(session, type, csvText, byteLength));
    }
    return apiSuccess(await runImportForAdmin(session, type, fileName, csvText, byteLength), 201);
  } catch (error) {
    return apiError(error);
  }
}
