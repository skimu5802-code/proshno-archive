import { z } from "zod";

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .regex(/^01[3-9][0-9]{8}$/)
      .nullable()
      .optional(),
  ),
  departmentId: z.string().nullable().optional(),
  academicYear: z.coerce.number().int().min(1).max(4).nullable().optional(),
  collegeName: z.string().trim().max(200).nullable().optional(),
});

export type ProfileUpdateInput = z.input<typeof profileUpdateSchema>;
export type ProfileUpdateOutput = z.infer<typeof profileUpdateSchema>;
export type ProfileValues = ProfileUpdateInput;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
});

export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type ChangePasswordOutput = z.infer<typeof changePasswordSchema>;
export type ChangePasswordValues = ChangePasswordInput;
