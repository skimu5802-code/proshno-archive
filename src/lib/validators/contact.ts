import { z } from "zod";

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const questionLinkSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) =>
      value.startsWith("/") ||
      value.startsWith("http://") ||
      value.startsWith("https://"),
    "question link must be a path or URL",
  );

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(1).max(5000),
  questionLink: z.preprocess(emptyToUndefined, questionLinkSchema.optional()),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactOutput = z.infer<typeof contactSchema>;
export type ContactValues = ContactInput;
