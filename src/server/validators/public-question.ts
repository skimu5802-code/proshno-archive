import { z } from "zod";

export const RECENT_PAGE_SIZE = 24;

const programSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "program must be a slug")
  .max(80);

export const recentQuestionsQuerySchema = z.object({
  program: programSlugSchema.optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

export type RecentQuestionsQuery = z.infer<typeof recentQuestionsQuerySchema>;
