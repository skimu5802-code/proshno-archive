import { z } from "zod";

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

export type CodeValues = z.infer<typeof twoFactorCodeSchema>;
