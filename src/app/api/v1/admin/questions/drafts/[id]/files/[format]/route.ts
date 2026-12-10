import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { ValidationError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { removeFileForAdmin } from "@/server/services/question-upload-service";
import type { FileFormat } from "@/generated/prisma/client";

const FORMATS: readonly FileFormat[] = ["pdf", "docx", "md"];

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; format: string }> },
) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "DELETE", "/api/v1/admin/questions/drafts/[id]/files/[format]");
    const session = await requireAdminAreaSession(token);
    const { id, format } = await params;
    if (!FORMATS.includes(format as FileFormat)) {
      throw new ValidationError(messages.adminUpload.wrongType);
    }
    return apiSuccess(await removeFileForAdmin(session, BigInt(id), format as FileFormat));
  } catch (error) {
    return apiError(error);
  }
}
