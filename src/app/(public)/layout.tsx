import type { ReactNode } from "react";
import { Suspense } from "react";
import { messages } from "@/lib/messages";
import { MaintenanceBanner } from "@/components/public/maintenance-banner";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader, SiteHeaderFallback } from "@/components/public/site-header";
import { getPopularDepartments } from "@/server/services/public-department-service";
import * as homeRepo from "@/server/repositories/home-repository";

async function HeaderWithData() {
  const [departments, courses] = await Promise.all([
    getPopularDepartments(6),
    homeRepo.listPopularCourses(6),
  ]);

  return (
    <SiteHeader
      popularDepartments={departments.map((department) => ({
        slug: department.slug,
        nameBn: department.nameBn,
      }))}
      popularCourses={courses.map((course) => ({
        code: course.code,
        slug: course.code
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, ""),
      }))}
    />
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[70] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-control focus:bg-primary focus:px-4 focus:text-small focus:font-medium focus:text-primary-contrast"
      >
        {messages.system.skipToContent}
      </a>
      <Suspense fallback={<SiteHeaderFallback />}>
        <HeaderWithData />
      </Suspense>
      <Suspense fallback={null}>
        <MaintenanceBanner />
      </Suspense>
      <main id="main-content" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
