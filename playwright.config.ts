import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { defineConfig, devices } from "@playwright/test";

const fileEnv = parse(readFileSync(".env", "utf8"));
const databaseUrl = new URL(fileEnv.DATABASE_URL ?? "postgresql://localhost/placeholder");
databaseUrl.pathname = "/proshno_archive_test";
const testDatabaseUrl = databaseUrl.toString();

const baseEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined) {
    baseEnv[key] = value;
  }
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 5"],
        viewport: { width: 360, height: 800 },
      },
    },
  ],
  webServer: {
    command: "npm run dev -- --port 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    env: { ...baseEnv, DATABASE_URL: testDatabaseUrl },
  },
});
