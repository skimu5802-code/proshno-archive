import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getEnv } from "@/server/env";

/** robots.txt (B6): public pages crawlable; admin/auth/account/API blocked. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const siteUrl = getEnv().APP_URL;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/account", "/login", "/signup", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
