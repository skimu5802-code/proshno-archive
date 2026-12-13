import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { courseSlugFromCode } from "@/lib/course-code";
import { getEnv } from "@/server/env";
import * as sitemapRepo from "@/server/repositories/sitemap-repository";

const STATIC_PATHS = ["/", "/about", "/privacy", "/terms", "/contact", "/recent"] as const;

/**
 * Sitemap (B6): static pages + every public department, program-year,
 * course and published question. Cached like other public data.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("questions");
  cacheTag("courses");
  cacheTag("departments");

  const siteUrl = getEnv().APP_URL;
  const now = new Date();

  const [departments, programYears, courses, questions] = await Promise.all([
    sitemapRepo.listSitemapDepartments(),
    sitemapRepo.listSitemapProgramYears(),
    sitemapRepo.listSitemapCourses(),
    sitemapRepo.listSitemapQuestions(),
  ]);

  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "/" ? "daily" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));

  for (const department of departments) {
    entries.push({
      url: `${siteUrl}/department/${department.slug}`,
      lastModified: department.updatedAt ?? now,
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }

  for (const row of programYears) {
    entries.push({
      url: `${siteUrl}/department/${row.departments.slug}/${row.programs.slug}/${row.academicYear}`,
      lastModified: row.updatedAt ?? now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  for (const course of courses) {
    entries.push({
      url: `${siteUrl}/course/${courseSlugFromCode(course.code)}`,
      lastModified: course.updatedAt ?? now,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const question of questions) {
    entries.push({
      url: `${siteUrl}/question/${question.slug}`,
      lastModified: question.updatedAt ?? now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return entries;
}
