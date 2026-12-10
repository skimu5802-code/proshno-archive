import type { Metadata } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { messages } from "@/lib/messages";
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
  title: messages.site.name,
  description: messages.site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${notoSansBn.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-body text-text">
        <ThemeProvider>
          <OfflineBanner />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
