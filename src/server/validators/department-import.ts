import { z } from "zod";

export const DEPARTMENT_CSV_HEADERS = [
  "faculty_slug",
  "code",
  "slug",
  "name_bn",
  "name_en",
  "sort_order",
] as const;

export const departmentRowSchema = z.object({
  facultySlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  code: z.string().regex(/^[A-Z0-9]{2,10}$/),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  nameBn: z.string().min(1),
  nameEn: z.string().min(1),
  sortOrder: z.coerce.number().int().positive(),
});

export type DepartmentRow = z.infer<typeof departmentRowSchema>;
