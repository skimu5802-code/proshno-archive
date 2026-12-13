import { z } from "zod";

export const examKindSchema = z.enum(["regular", "improvement", "special"]);
export type ExamKindInput = z.infer<typeof examKindSchema>;

export const examInputSchema = z.object({
  examYear: z.coerce.number().int().min(1990).max(2100),
  sessionLabel: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/)
    .nullable()
    .optional(),
  kind: examKindSchema.default("regular"),
});

export type ExamInput = z.infer<typeof examInputSchema>;

export const draftCreateSchema = z.object({
  courseId: z.string().regex(/^\d+$/),
  exam: examInputSchema,
  variant: z.string().trim().max(100).default(""),
});

export type DraftCreateInput = z.infer<typeof draftCreateSchema>;

export const draftUpdateSchema = z.object({
  courseId: z.string().regex(/^\d+$/).optional(),
  exam: examInputSchema.optional(),
  variant: z.string().trim().max(100).optional(),
});

export type DraftUpdateInput = z.infer<typeof draftUpdateSchema>;

export const submitActionSchema = z.enum(["submit_for_review", "publish", "keep_draft"]);
export type SubmitAction = z.infer<typeof submitActionSchema>;

export const submitQuestionSchema = z.object({
  action: submitActionSchema,
});

export type SubmitQuestionInput = z.infer<typeof submitQuestionSchema>;

export const reviewApproveSchema = z.object({
  checklist: z
    .object({
      courseMatches: z.boolean().default(false),
      readable: z.boolean().default(false),
      complete: z.boolean().default(false),
      notDuplicate: z.boolean().default(false),
    })
    .default(() => ({
      courseMatches: false,
      readable: false,
      complete: false,
      notDuplicate: false,
    })),
});

export type ReviewApproveInput = z.infer<typeof reviewApproveSchema>;

export const reviewRejectSchema = z.object({
  reason: z.string().trim().min(10).max(500),
});

export type ReviewRejectInput = z.infer<typeof reviewRejectSchema>;
