import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug must be lowercase letters, digits and single hyphens");

export const departmentInputSchema = z.object({
  facultyId: z.string().regex(/^\d+$/).nullable(),
  code: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{2,10}$/),
  slug: slugSchema,
  nameBn: z.string().trim().min(1).max(200),
  nameEn: z.string().trim().min(1).max(200),
  sortOrder: z.coerce.number().int().min(0).max(100000),
  isActive: z.boolean().default(true),
});

export type DepartmentInput = z.infer<typeof departmentInputSchema>;

export const departmentActiveSchema = z.object({
  isActive: z.boolean(),
});

export const facultyInputSchema = z.object({
  slug: slugSchema,
  nameBn: z.string().trim().min(1).max(200),
  nameEn: z.string().trim().min(1).max(200),
  sortOrder: z.coerce.number().int().min(0).max(100000).default(0),
});

export type FacultyInput = z.infer<typeof facultyInputSchema>;
