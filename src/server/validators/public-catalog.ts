import { z } from "zod";

/** Courses per page on the program-year listing (spec: pagination when > 24). */
export const PROGRAM_YEAR_PAGE_SIZE = 24;

/** Popular courses shown on the department page. */
export const POPULAR_COURSE_LIMIT = 6;

export const departmentSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "department must be a slug")
  .max(80);

export const programSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "program must be a slug")
  .max(80);

/** URL course slug, e.g. "eco-101" (canonical) or "eco101". */
export const courseSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "course must be a code slug")
  .max(40);

export const academicYearSchema = z.coerce.number().int().min(1).max(10);

/** URL academic-year segment like "1".."4"; also rejects "01" and junk. */
export const academicYearParamSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/, "academic year must be a positive integer")
  .transform((value) => Number.parseInt(value, 10))
  .refine((value) => value >= 1 && value <= 10, "academic year out of range");

export const departmentPageQuerySchema = z.object({
  program: programSlugSchema.optional(),
});

export type DepartmentPageQuery = z.infer<typeof departmentPageQuerySchema>;

export const programYearQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  semester: z.coerce.number().int().min(1).max(4).optional(),
  sort: z.enum(["code", "questions"]).default("code"),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

export type ProgramYearQuery = z.infer<typeof programYearQuerySchema>;

export const coursePageQuerySchema = z.object({
  year: z
    .number()
    .int()
    .min(1900)
    .max(2100)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type CoursePageQuery = z.infer<typeof coursePageQuerySchema>;

/** Raw searchParams from a public page: values arrive as string | string[]. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
