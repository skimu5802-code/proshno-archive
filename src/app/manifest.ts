import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "প্রশ্ন আর্কাইভ",
    short_name: "প্রশ্ন আর্কাইভ",
    description: "জাতীয় বিশ্ববিদ্যালয়ের বিগত সালের প্রশ্নের সংগ্রহশালা",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2554C7",
    lang: "bn",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
