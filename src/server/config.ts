/** Operational limits. Move to site_settings when the settings service exists. */
export const RATE_LIMITS = {
  login: { limit: 10, windowMs: 15 * 60 * 1000 },
  signup: { limit: 5, windowMs: 60 * 60 * 1000 },
  passwordReset: { limit: 5, windowMs: 60 * 60 * 1000 },
  resendVerification: { limit: 5, windowMs: 60 * 60 * 1000 },
  twoFactor: { limit: 5, windowMs: 15 * 60 * 1000 },
  contact: { limit: 5, windowMs: 60 * 60 * 1000 },
  download: { limit: 30, windowMs: 60 * 1000 },
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
