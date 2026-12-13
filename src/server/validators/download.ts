import { z } from "zod";

export const DOWNLOAD_TOKEN_TTL_MS = 30_000;
export const DOWNLOAD_TOKEN_TTL_SECONDS = 30;

export const questionSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "question must be a slug")
  .max(160);

export const downloadRequestSchema = z.object({
  format: z.enum(["pdf", "docx", "md"]).default("pdf"),
});

export type DownloadRequestInput = z.infer<typeof downloadRequestSchema>;

export const downloadTokenSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{16,128}$/, "invalid download token")
  .max(128);
