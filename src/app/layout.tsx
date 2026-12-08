import type { Metadata } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "proshnoarchive.com",
  description: "জাতীয় বিশ্ববিদ্যালয়ের বিগত পরীক্ষার প্রশ্নপত্রের আর্কাইভ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
