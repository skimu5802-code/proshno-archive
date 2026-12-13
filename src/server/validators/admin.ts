import { z } from "zod";

export const adminCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

export const totpCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/),
});

/** Accepts either a six-digit TOTP or a recovery code. */
export const twoFactorCodeSchema = z.object({
  code: z.string().trim().min(6).max(32),
});

export type AdminCreateInput = z.infer<typeof adminCreateSchema>;
