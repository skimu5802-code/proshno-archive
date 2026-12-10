import { describe, expect, it } from "vitest";
import { parseEnv } from "@/server/env";

const VALID_BASE_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  APP_URL: "https://proshnoarchive.com",
  DATABASE_URL: "postgresql://postgres:secret@127.0.0.1:5432/proshno_archive",
  SESSION_SECRET: "a-very-long-random-session-secret-32chars",
  STORAGE_LOCAL_ROOT: "./storage/uploads",
};

describe("parseEnv", () => {
  it("parses valid required variables and applies defaults", () => {
    const parsed = parseEnv(VALID_BASE_ENV);

    expect(parsed.NODE_ENV).toBe("test");
    expect(parsed.APP_URL).toBe("https://proshnoarchive.com");
    expect(parsed.WATERMARK_CONCURRENCY).toBe(4);
    expect(parsed.NEXT_PUBLIC_SITE_NAME).toBe("proshnoarchive.com");
    expect(parsed.ADMIN_2FA_REQUIRED).toBe(false);
  });

  it("throws when required variables are missing without leaking values", () => {
    const partial: NodeJS.ProcessEnv = {
      NODE_ENV: "production",
      SESSION_SECRET: "super-secret-value-that-must-not-be-logged-1234",
    };

    expect(() => parseEnv(partial)).toThrowError(/APP_URL/);
    expect(() => parseEnv(partial)).toThrowError(/DATABASE_URL/);
    expect(() => parseEnv(partial)).toThrowError(/STORAGE_LOCAL_ROOT/);

    try {
      parseEnv(partial);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).not.toContain("super-secret-value");
    }
  });

  it("rejects non-postgres DATABASE_URL", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        DATABASE_URL: "mysql://user:pass@localhost:3306/db",
      }),
    ).toThrowError(/DATABASE_URL/);
  });

  it("rejects short SESSION_SECRET", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        SESSION_SECRET: "too-short",
      }),
    ).toThrowError(/SESSION_SECRET/);
  });

  it("rejects STORAGE_LOCAL_ROOT inside public directory", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        STORAGE_LOCAL_ROOT: "./public/uploads",
      }),
    ).toThrowError(/STORAGE_LOCAL_ROOT/);

    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        STORAGE_LOCAL_ROOT: "public",
      }),
    ).toThrowError(/STORAGE_LOCAL_ROOT/);
  });

  it("rejects partial Google OAuth configuration", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        GOOGLE_CLIENT_ID: "google-id-only",
      }),
    ).toThrowError(/GOOGLE_CLIENT_SECRET/);

    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        GOOGLE_CLIENT_SECRET: "google-secret-only",
      }),
    ).toThrowError(/GOOGLE_CLIENT_ID/);
  });

  it("accepts positive integer WATERMARK_CONCURRENCY", () => {
    const parsed = parseEnv({
      ...VALID_BASE_ENV,
      WATERMARK_CONCURRENCY: "6",
    });
    expect(parsed.WATERMARK_CONCURRENCY).toBe(6);

    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        WATERMARK_CONCURRENCY: "0",
      }),
    ).toThrowError(/WATERMARK_CONCURRENCY/);
  });

  it("rejects an invalid APP_URL", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        APP_URL: "not-a-url",
      }),
    ).toThrowError(/APP_URL/);
  });

  it("treats empty optional variables as undefined", () => {
    const parsed = parseEnv({
      ...VALID_BASE_ENV,
      SMTP_HOST: "",
      SMTP_PORT: "",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      TOTP_ENCRYPTION_KEY: "",
      IP_HASH_SALT: "",
      NEXT_PUBLIC_SITE_NAME: "",
    });

    expect(parsed.SMTP_HOST).toBeUndefined();
    expect(parsed.SMTP_PORT).toBeUndefined();
    expect(parsed.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(parsed.TOTP_ENCRYPTION_KEY).toBeUndefined();
    expect(parsed.NEXT_PUBLIC_SITE_NAME).toBe("proshnoarchive.com");
    expect(parsed.ADMIN_2FA_REQUIRED).toBe(false);
  });

  it("parses ADMIN_2FA_REQUIRED=true as enforced", () => {
    const parsed = parseEnv({ ...VALID_BASE_ENV, ADMIN_2FA_REQUIRED: "true" });
    expect(parsed.ADMIN_2FA_REQUIRED).toBe(true);
  });

  it("rejects partial SMTP configuration", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        SMTP_USER: "mailer@example.com",
      }),
    ).toThrowError(/SMTP_PASS/);
  });

  it("rejects a storage root inside an absolute public path", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        STORAGE_LOCAL_ROOT: "C:/sites/example.com/public/uploads",
      }),
    ).toThrowError(/STORAGE_LOCAL_ROOT/);
  });
});
