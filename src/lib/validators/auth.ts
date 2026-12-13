import { z } from "zod";

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const signupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  phone: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .regex(/^01[3-9][0-9]{8}$/)
      .optional(),
  ),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const tokenSchema = z.object({
  token: z.string().trim().min(20).max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(255),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(200),
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
});

// Input types (what the form sends to the schema)
export type SignupInput = z.input<typeof signupSchema>;
export type LoginInput = z.input<typeof loginSchema>;
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;

// Output types (what comes out after validation)
export type SignupOutput = z.infer<typeof signupSchema>;
export type LoginOutput = z.infer<typeof loginSchema>;
export type ForgotPasswordOutput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordOutput = z.infer<typeof resetPasswordSchema>;

// Form values use input types
export type SignupValues = SignupInput;
export type LoginValues = LoginInput;
export type ForgotValues = ForgotPasswordInput;
export type ResetValues = ResetPasswordInput;
