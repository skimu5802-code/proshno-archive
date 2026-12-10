"use client";

import { Inter, Noto_Sans_Bengali } from "next/font/google";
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

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html
      lang="bn"
      className={`${notoSansBn.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-body text-text">
        <main className="container-page flex flex-1 flex-col items-center gap-3 py-10 text-center">
          <h1 className="text-h1 font-bold text-text">{messages.system.errorTitle}</h1>
          <p className="text-body text-text-muted">{messages.system.errorBody}</p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-12 items-center justify-center rounded-control bg-primary px-6 text-body font-medium text-primary-contrast transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {messages.system.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
