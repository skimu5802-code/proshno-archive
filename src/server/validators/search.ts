import { z } from "zod";

export const suggestionsQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
});

export type SuggestionsQuery = z.infer<typeof suggestionsQuerySchema>;
