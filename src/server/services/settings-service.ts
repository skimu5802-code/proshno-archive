import { getPrisma } from "@/server/db/client";
import { io } from "next/cache";
import { messages } from "@/lib/messages";
import { ForbiddenError, ValidationError } from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as settingsRepo from "@/server/repositories/settings-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { getEnv } from "@/server/env";
import {
  settingsDownloadSchema,
  settingsGeneralSchema,
  type SettingsDownloadInput,
  type SettingsGeneralInput,
} from "@/server/validators/admin-users";

const SETTINGS_CACHE_TTL_MS = 60_000;

let cachedSettings: Record<string, unknown> | null = null;
let cacheExpiry = 0;

export async function getSettings(): Promise<Record<string, unknown>> {
  await io();
  const now = Date.now();
  if (cachedSettings && now < cacheExpiry) {
    return cachedSettings;
  }
  const rows = await getPrisma().siteSetting.findMany();
  cachedSettings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  cacheExpiry = now + SETTINGS_CACHE_TTL_MS;
  return cachedSettings;
}

export async function isGoogleLoginEnabled(): Promise<boolean> {
  const settings = await getSettings();
  return settings.google_login_enabled === true;
}

export function invalidateSettingsCache(): void {
  cachedSettings = null;
  cacheExpiry = 0;
}

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

export interface SettingsView {
  general: {
    registrationOpen: boolean;
    googleLoginEnabled: boolean;
    googleCredentialsConfigured: boolean;
    updatedAt: string | null;
  };
  download: {
    questionPrice: number;
    dailyDownloadLimit: number;
    maxUploadMb: number;
    watermarkText: string;
    updatedAt: string | null;
  };
  email: {
    configured: boolean;
    updatedAt: string | null;
  };
}

function settingUpdatedAt(rows: { key: string; updatedAt: Date }[], key: string): string | null {
  const row = rows.find((entry) => entry.key === key);
  return row ? row.updatedAt.toISOString() : null;
}

export async function getSettingsForAdmin(session: AdminAreaSession): Promise<SettingsView> {
  requireSuperAdmin(session);
  const [settings, rows] = await Promise.all([getSettings(), settingsRepo.listSettings()]);
  const env = getEnv();
  const googleConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const emailConfigured = Boolean(env.RESEND_API_KEY || env.SMTP_HOST);

  const price = typeof settings.question_price === "number" ? settings.question_price : 0;
  const dailyLimit =
    typeof settings.daily_download_limit === "number" ? settings.daily_download_limit : 20;
  const maxUploadMb = typeof settings.max_upload_mb === "number" ? settings.max_upload_mb : 10;
  const watermarkText = typeof settings.watermark_text === "string" ? settings.watermark_text : "";

  return {
    general: {
      registrationOpen: settings.registration_open !== false,
      googleLoginEnabled: settings.google_login_enabled === true && googleConfigured,
      googleCredentialsConfigured: googleConfigured,
      updatedAt:
        settingUpdatedAt(rows, "registration_open") ??
        settingUpdatedAt(rows, "google_login_enabled"),
    },
    download: {
      questionPrice: price,
      dailyDownloadLimit: dailyLimit,
      maxUploadMb,
      watermarkText,
      updatedAt:
        settingUpdatedAt(rows, "question_price") ??
        settingUpdatedAt(rows, "daily_download_limit") ??
        settingUpdatedAt(rows, "max_upload_mb") ??
        settingUpdatedAt(rows, "watermark_text"),
    },
    email: {
      configured: emailConfigured,
      updatedAt: null,
    },
  };
}

export async function updateGeneralSettingsForAdmin(
  session: AdminAreaSession,
  input: unknown,
): Promise<SettingsView["general"]> {
  requireSuperAdmin(session);
  const parsed = settingsGeneralSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: SettingsGeneralInput = parsed.data;

  const env = getEnv();
  const googleConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const googleEnabled = data.googleLoginEnabled && googleConfigured;

  const before = await getSettings();
  await getPrisma().$transaction(async (tx) => {
    await settingsRepo.upsertSetting(
      tx,
      "registration_open",
      data.registrationOpen,
      session.userId,
    );
    await settingsRepo.upsertSetting(tx, "google_login_enabled", googleEnabled, session.userId);
    await writeAudit(tx, {
      actorId: session.userId,
      action: "settings.general_update",
      entityType: "site_setting",
      entityId: "general",
      beforeData: {
        registration_open: before.registration_open ?? null,
        google_login_enabled: before.google_login_enabled ?? null,
      },
      afterData: {
        registration_open: data.registrationOpen,
        google_login_enabled: googleEnabled,
      },
    });
  });
  invalidateSettingsCache();

  const view = await getSettingsForAdmin(session);
  return view.general;
}

export async function updateDownloadSettingsForAdmin(
  session: AdminAreaSession,
  input: unknown,
): Promise<SettingsView["download"]> {
  requireSuperAdmin(session);
  const parsed = settingsDownloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: SettingsDownloadInput = parsed.data;

  const before = await getSettings();
  await getPrisma().$transaction(async (tx) => {
    await settingsRepo.upsertSetting(tx, "question_price", data.questionPrice, session.userId);
    await settingsRepo.upsertSetting(
      tx,
      "daily_download_limit",
      data.dailyDownloadLimit,
      session.userId,
    );
    await settingsRepo.upsertSetting(tx, "max_upload_mb", data.maxUploadMb, session.userId);
    await settingsRepo.upsertSetting(tx, "watermark_text", data.watermarkText, session.userId);
    await writeAudit(tx, {
      actorId: session.userId,
      action: "settings.download_update",
      entityType: "site_setting",
      entityId: "download",
      beforeData: {
        question_price: before.question_price ?? null,
        daily_download_limit: before.daily_download_limit ?? null,
        max_upload_mb: before.max_upload_mb ?? null,
        watermark_text: before.watermark_text ?? null,
      },
      afterData: {
        question_price: data.questionPrice,
        daily_download_limit: data.dailyDownloadLimit,
        max_upload_mb: data.maxUploadMb,
        watermark_text: data.watermarkText,
      },
    });
  });
  invalidateSettingsCache();

  const view = await getSettingsForAdmin(session);
  return view.download;
}

/** Maintenance banner text from the `maintenance_message` setting; null when unset/empty. */
export async function getMaintenanceMessage(): Promise<string | null> {
  const settings = await getSettings();
  const value = settings.maintenance_message;
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}
