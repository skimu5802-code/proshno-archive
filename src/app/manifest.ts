import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { messages } from "@/lib/messages";

/** PWA manifest (B6/SEO): installable metadata for crawlers and browsers. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  return {
    name: messages.site.nameBn,
    short_name: messages.site.nameBn,
    description: messages.site.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "bn",
    dir: "ltr",
    background_color: "#ffffff",
    theme_color: "#2554c7",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
