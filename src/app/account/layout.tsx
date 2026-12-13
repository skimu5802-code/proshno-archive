import type { ReactNode } from "react";
import { Suspense } from "react";
import { SiteHeader, SiteHeaderFallback } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { getPopularDepartments } from "@/server/services/public-department-service";
import * as homeRepo from "@/server/repositories/home-repository";
import { courseSlugFromCode } from "@/lib/course-code";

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
        slug: courseSlugFromCode(course.code),
      }))}
    />
  );
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<SiteHeaderFallback />}>
        <HeaderWithData />
      </Suspense>
      {children}
      <SiteFooter />
    </>
  );
}
