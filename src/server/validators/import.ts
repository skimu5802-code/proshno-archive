import { z } from "zod";
import { normalizeCourseCode } from "@/lib/course-code";

export const COURSE_OFFERING_CSV_HEADERS = [
  "course_code",
  "course_name_bn",
  "course_name_en",
  "credit",
  "department_slug",
  "program_slug",
  "academic_year",
  "semester",
  "syllabus_session",
  "course_type",
] as const;

const optionalNumber = (schema: z.ZodType<number>) =>
  z.preprocess((value) => (value === "" || value === null ? null : value), schema.nullable());

export const courseOfferingRowSchema = z.object({
  courseCode: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .refine((value) => normalizeCourseCode(value).length >= 2, {
      message: "course_code must contain at least 2 letters or digits",
    }),
  courseNameBn: z.string().trim().max(300),
  courseNameEn: z.string().trim().max(300),
  credit: optionalNumber(z.coerce.number().min(0).max(99.9)),
  departmentSlug: z.string().trim().min(1).max(100),
  programSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  academicYear: z.coerce.number().int().min(1).max(4),
  semester: optionalNumber(z.coerce.number().int().min(1).max(2)),
  syllabusSession: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/)
    .nullable(),
  courseType: z
    .preprocess(
      (value) => (value === "" || value === null || value === undefined ? "core" : value),
      z.enum(["core", "optional"]),
    )
    .default("core"),
});

export type CourseOfferingRow = z.infer<typeof courseOfferingRowSchema>;

export const importTypeSchema = z.enum(["departments", "course_offerings"]);
export type ImportType = z.infer<typeof importTypeSchema>;
