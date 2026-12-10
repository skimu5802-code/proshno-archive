import { cookies } from "next/headers";
import { apiError, apiSuccess } from "@/server/api-response";
import { requireAdminAreaSession, requireRouteAccess } from "@/server/services/auth-service";
import { checkDuplicateIdentity } from "@/server/services/question-upload-service";
import { examInputSchema } from "@/server/validators/question";
import { ValidationError } from "@/server/errors/app-error";
import { messages } from "@/lib/messages";
import { z } from "zod";

const checkSchema = z.object({
  courseId: z.string().regex(/^\d+$/),
  exam: examInputSchema,
  variant: z.string().trim().max(100).default(""),
});

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("session")?.value;
    await requireRouteAccess(token, "POST", "/api/v1/admin/questions/upload-check");
    const session = await requireAdminAreaSession(token);
    const body: unknown = await request.json();
    const parsed = checkSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
    }
    const result = await checkDuplicateIdentity(session, {
      courseId: BigInt(parsed.data.courseId),
      exam: parsed.data.exam,
      variant: parsed.data.variant,
    });
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
