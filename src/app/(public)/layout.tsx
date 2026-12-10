import type { ReactNode } from "react";
import { Suspense } from "react";
import { MaintenanceBanner } from "@/components/public/maintenance-banner";
import { SiteHeader } from "@/components/public/site-header";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={null}>
        <MaintenanceBanner />
      </Suspense>
      {children}
    </>
  );
}
