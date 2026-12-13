import { z } from "zod";
import { emptyToUndefined } from "@/lib/validators/coercion";

export const SEARCH_PAGE_SIZE = 24;

export const suggestionsQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
});

export type SuggestionsQuery = z.infer<typeof suggestionsQuerySchema>;

const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be a slug")
  .max(80);

export const searchPageQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  dept: z.preprocess(emptyToUndefined, slugSchema.optional()),
  program: z.preprocess(emptyToUndefined, slugSchema.optional()),
  year: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(10).optional()),
  exam: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1900).max(2100).optional()),
  format: z
    .preprocess(
      (value) => (value === "" || value === null || value === undefined ? undefined : value),
      z.enum(["pdf", "docx", "md"]).optional(),
    )
    .default("pdf"),
  sort: z
    .preprocess(
      (value) => (value === "" || value === null || value === undefined ? undefined : value),
      z.enum(["relevance", "new", "downloads"]).optional(),
    )
    .default("relevance"),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

export type SearchPageQuery = z.infer<typeof searchPageQuerySchema>;
export type SearchSort = "relevance" | "new" | "downloads";
