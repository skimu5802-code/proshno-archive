import { z } from "zod";
import { normalizeCourseCode } from "@/server/validators/course-code";

export const courseCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(20)
  .refine((value) => normalizeCourseCode(value).length >= 2, {
    message: "code must contain at least 2 letters or digits",
  });

export const courseInputSchema = z.object({
  code: courseCodeSchema,
  nameBn: z.string().trim().max(300).nullable().optional(),
  nameEn: z.string().trim().max(300).nullable().optional(),
  credit: z.coerce.number().min(0).max(99.9).nullable().optional(),
});

export type CourseInput = z.infer<typeof courseInputSchema>;

export const courseTypeSchema = z.enum(["core", "optional"]);
export type CourseTypeInput = z.infer<typeof courseTypeSchema>;

export const offeringInputSchema = z.object({
  departmentId: z.string().regex(/^\d+$/),
  programId: z.string().regex(/^\d+$/),
  academicYear: z.coerce.number().int().min(1).max(4),
  semester: z.coerce.number().int().min(1).max(2).nullable().optional(),
  syllabusSession: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/)
    .nullable()
    .optional(),
  courseType: courseTypeSchema.default("core"),
});

export type OfferingInput = z.infer<typeof offeringInputSchema>;

/** One offering definition expanded to every active department (DATABASE.md §6). */
export const offeringForAllDepartmentsSchema = z.object({
  programId: z.string().regex(/^\d+$/),
  academicYear: z.coerce.number().int().min(1).max(4),
  semester: z.coerce.number().int().min(1).max(2).nullable().optional(),
  syllabusSession: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/)
    .nullable()
    .optional(),
  courseType: courseTypeSchema.default("core"),
});

export type OfferingForAllDepartmentsInput = z.infer<typeof offeringForAllDepartmentsSchema>;

/** Bulk add: selected course rows × department columns in one transaction (A4). */
export const offeringBulkSchema = z.object({
  courseIds: z.array(z.string().regex(/^\d+$/)).min(1).max(200),
  departmentIds: z.array(z.string().regex(/^\d+$/)).min(1).max(100),
  programId: z.string().regex(/^\d+$/),
  academicYear: z.coerce.number().int().min(1).max(4),
  semester: z.coerce.number().int().min(1).max(2).nullable().optional(),
  syllabusSession: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/)
    .nullable()
    .optional(),
  courseType: courseTypeSchema.default("core"),
});

export type OfferingBulkInput = z.infer<typeof offeringBulkSchema>;
