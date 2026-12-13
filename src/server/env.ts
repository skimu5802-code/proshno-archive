import { z } from "zod";

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

function optionalString(schema: z.ZodString) {
  return z.preprocess(emptyToUndefined, schema.optional());
}

function isInsidePublicPath(rawPath: string): boolean {
  const normalized = rawPath
    .trim()
    .replaceAll("\\", "/")
    .replace(/^(\.\/)+/, "")
    .replace(/\/+$/, "")
    .toLowerCase();

  return (
    normalized === "public" ||
    normalized.startsWith("public/") ||
    normalized.includes("/public/") ||
    normalized.endsWith("/public")
  );
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z
      .string()
      .trim()
      .url("Must be a valid URL")
      .transform((url) => url.replace(/\/+$/, "")),
    DATABASE_URL: z
      .string()
      .trim()
      .min(1, "Required")
      .refine(
        (url) => url.startsWith("postgres://") || url.startsWith("postgresql://"),
        "Must be a PostgreSQL connection string (postgres:// or postgresql://)",
      ),
    SESSION_SECRET: z.string().min(32, "Must be at least 32 characters for session token security"),
    STORAGE_LOCAL_ROOT: z
      .string()
      .trim()
      .min(1, "Required")
      .refine(
        (dir) => !isInsidePublicPath(dir),
        "Storage directory must never reside inside public/",
      ),
    WATERMARK_CONCURRENCY: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(32).default(4),
    ),
    TOTP_ENCRYPTION_KEY: optionalString(z.string().min(32, "Must be at least 32 characters")),
    ADMIN_2FA_REQUIRED: z.preprocess(
      (value) => (typeof value === "string" ? value.trim().toLowerCase() === "true" : value),
      z.boolean().default(false),
    ),
    IP_HASH_SALT: optionalString(z.string().min(16, "Must be at least 16 characters")),
    SMTP_HOST: optionalString(z.string().min(1)),
    SMTP_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).optional()),
    SMTP_USER: optionalString(z.string().min(1)),
    SMTP_PASS: optionalString(z.string().min(1)),
    MAIL_FROM: optionalString(z.string().email("Must be a valid email address")),
    CONTACT_EMAIL: optionalString(z.string().email("Must be a valid email address")),
    RESEND_API_KEY: optionalString(z.string().min(1)),
    GOOGLE_CLIENT_ID: optionalString(z.string().min(1)),
    GOOGLE_CLIENT_SECRET: optionalString(z.string().min(1)),
    NEXT_PUBLIC_SITE_NAME: z.preprocess(
      emptyToUndefined,
      z.string().min(1).default("proshnoarchive.com"),
    ),
    // Analytics + search-console verification (all optional; unset = disabled).
    NEXT_PUBLIC_GA_ID: optionalString(
      z
        .string()
        .regex(/^G-[A-Z0-9]+$/i)
        .max(32),
    ),
    NEXT_PUBLIC_GTM_ID: optionalString(
      z
        .string()
        .regex(/^GTM-[A-Z0-9]+$/i)
        .max(32),
    ),
    GOOGLE_SITE_VERIFICATION: optionalString(z.string().min(1).max(200)),
    BING_SITE_VERIFICATION: optionalString(z.string().min(1).max(200)),
    YANDEX_SITE_VERIFICATION: optionalString(z.string().min(1).max(200)),
    ANALYTICS_ENABLED: z.preprocess(
      (value) => (typeof value === "string" ? value.trim().toLowerCase() === "true" : value),
      z.boolean().default(false),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.GOOGLE_CLIENT_ID && !data.GOOGLE_CLIENT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["GOOGLE_CLIENT_SECRET"],
        message: "Required when GOOGLE_CLIENT_ID is set",
      });
    }
    if (data.GOOGLE_CLIENT_SECRET && !data.GOOGLE_CLIENT_ID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["GOOGLE_CLIENT_ID"],
        message: "Required when GOOGLE_CLIENT_SECRET is set",
      });
    }
    if (data.SMTP_USER && !data.SMTP_PASS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SMTP_PASS"],
        message: "Required when SMTP_USER is set",
      });
    }
    if (data.SMTP_PASS && !data.SMTP_USER) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SMTP_USER"],
        message: "Required when SMTP_PASS is set",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Validates environment variables with Zod without leaking raw values on error. */
export function parseEnv(rawEnv: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => {
        const key = issue.path.join(".") || "ENV";
        return `- ${key}: ${issue.message}`;
      })
      .join("\n");
    throw new Error(`Invalid or missing environment configuration:\n${details}`);
  }
  return result.data;
}

let cachedEnv: Env | null = null;

/** Test-only: drop the cached env so a changed process.env is re-parsed. */
export function resetEnvCache(): void {
  cachedEnv = null;
}

/** Returns validated server environment variables, caching after initial parse. */
export function getEnv(): Env {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
