import { getPrisma } from "@/server/db/client";
import { io } from "next/cache";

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
