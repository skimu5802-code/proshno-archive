import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { Suspense } from "react";
import { Analytics, GtmNoScript } from "@/components/shared/analytics";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { messages } from "@/lib/messages";
import { getEnv } from "@/server/env";
import "@/styles/globals.css";

const notoSansBn = Noto_Sans_Bengali({
  weight: ["400", "500", "700"],
  subsets: ["bengali", "latin"],
  display: "swap",
  variable: "--font-bn",
});

const inter = Inter({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-en",
});

export const metadata: Metadata = {
  metadataBase: new URL(getEnv().APP_URL),
  title: {
    default: messages.site.nameBn,
    template: `%s | ${messages.site.nameBn}`,
  },
  description: messages.site.description,
  applicationName: messages.site.nameBn,
  keywords: ["জাতীয় বিশ্ববিদ্যালয়", "প্রশ্নপত্র", "অনার্স", "ডিগ্রি", "মাস্টার্স"],
  authors: [{ name: messages.site.name }],
  creator: messages.site.name,
  publisher: messages.site.name,
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    siteName: messages.site.nameBn,
    title: messages.site.nameBn,
    description: messages.site.description,
    url: "/",
    locale: "bn_BD",
  },
  twitter: {
    card: "summary_large_image",
    title: messages.site.nameBn,
    description: messages.site.description,
  },
  verification: (() => {
    const env = getEnv();
    const other: Record<string, string> = {};
    if (env.BING_SITE_VERIFICATION) {
      other["msvalidate.01"] = env.BING_SITE_VERIFICATION;
    }
    return {
      ...(env.GOOGLE_SITE_VERIFICATION ? { google: env.GOOGLE_SITE_VERIFICATION } : {}),
      ...(env.YANDEX_SITE_VERIFICATION ? { yandex: env.YANDEX_SITE_VERIFICATION } : {}),
      ...(Object.keys(other).length > 0 ? { other } : {}),
    };
  })(),
};

function analyticsGaId(): string | undefined {
  const env = getEnv();
  return env.ANALYTICS_ENABLED ? env.NEXT_PUBLIC_GA_ID : undefined;
}

function analyticsGtmId(): string | undefined {
  const env = getEnv();
  return env.ANALYTICS_ENABLED ? env.NEXT_PUBLIC_GTM_ID : undefined;
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${notoSansBn.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-body text-text">
        <GtmNoScript gtmId={analyticsGtmId()} />
        <ThemeProvider>
          <OfflineBanner />
          {children}
          <Toaster />
          <Suspense fallback={null}>
            <Analytics gaId={analyticsGaId()} gtmId={analyticsGtmId()} />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
