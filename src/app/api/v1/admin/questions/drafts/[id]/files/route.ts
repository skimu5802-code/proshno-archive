import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { attachFileForAdmin } from "@/server/services/question-upload-service";
import type { FileFormat } from "@/generated/prisma/client";

const FORMATS: readonly FileFormat[] = ["pdf", "docx", "md"];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/questions/drafts/[id]/files");
    const session = await requireAdminAreaSession(token);
    const { id } = await params;

    const formData = await request.formData();
    const file = formData.get("file");
    const formatValue = formData.get("format");
    if (!(file instanceof File)) {
      throw new ValidationError(messages.adminUpload.fileInvalid);
    }
    const format = (
      typeof formatValue === "string" ? formatValue : file.type.includes("pdf") ? "pdf" : "md"
    ) as FileFormat;
    if (!FORMATS.includes(format)) {
      throw new ValidationError(messages.adminUpload.wrongType);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await attachFileForAdmin(session, BigInt(id), {
      format,
      originalName: file.name,
      bytes,
    });
    return apiSuccess(result, 201);
  } catch (error) {
    return apiError(error);
  }
}
