import { cacheLife, cacheTag } from "next/cache";
import { slugify } from "@/lib/course-code";
import * as homeRepo from "@/server/repositories/home-repository";
import { getSettings } from "@/server/services/settings-service";
import { getRecentQuestions } from "@/server/services/public-recent-question-service";
import type { RecentQuestionItem } from "@/server/services/public-recent-question-service";

export interface HomeDepartment {
  slug: string;
  nameBn: string;
  nameEn: string;
  code: string;
  facultySortOrder: number | null;
  questionCount: number;
}

export interface HomeProgram {
  slug: string;
  level: "honours" | "degree_pass" | "masters_prelim" | "masters_final";
  nameBn: string;
  nameEn: string;
}

export interface PopularCourse {
  code: string;
  slug: string;
  nameBn: string | null;
  nameEn: string | null;
}

export interface HomeStats {
  questions: number;
  departments: number;
  courses: number;
}

export interface HomeData {
  departments: HomeDepartment[];
  programs: HomeProgram[];
  popularCourses: PopularCourse[];
  recentQuestions: RecentQuestionItem[];
  stats: HomeStats | null;
}

const POPULAR_COURSE_LIMIT = 6;
const RECENT_LIMIT = 6;
const DEFAULT_STAT_THRESHOLD = 100;

async function getHomeStatsCached(): Promise<HomeStats | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("questions");
  cacheTag("departments");
  cacheTag("courses");

  const [questions, departments, courses] = await Promise.all([
    homeRepo.countPublishedQuestions(),
    homeRepo.countActiveDepartments(),
    homeRepo.countCoursesWithPublishedQuestions(),
  ]);

  const settings = await getSettings();
  const rawThreshold = settings.home_stat_threshold;
  const threshold =
    typeof rawThreshold === "number" && Number.isFinite(rawThreshold) && rawThreshold >= 0
      ? rawThreshold
      : DEFAULT_STAT_THRESHOLD;

  if (questions <= threshold) {
    return null;
  }
  return { questions, departments, courses };
}

async function getHomeDepartmentsCached(): Promise<HomeDepartment[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("departments");
  cacheTag("questions");

  const rows = await homeRepo.listHomeDepartments();
  return rows.map((row) => ({
    slug: row.slug,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
    code: row.code,
    facultySortOrder: row.faculties?.sortOrder ?? null,
    questionCount: row._count.courseOfferings,
  }));
}

async function getHomeProgramsCached(): Promise<HomeProgram[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("departments");

  const rows = await homeRepo.listHomePrograms();
  return rows.map((row) => ({
    slug: row.slug,
    level: row.level,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
  }));
}

async function getPopularCoursesCached(): Promise<PopularCourse[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("courses");
  cacheTag("questions");

  const rows = await homeRepo.listPopularCourses(POPULAR_COURSE_LIMIT);
  return rows.map((row) => ({
    code: row.code,
    slug: slugify(row.code),
    nameBn: row.nameBn,
    nameEn: row.nameEn,
  }));
}

/** Home data: published-only departments, programs, popular courses, recent questions, stats. */
export async function getHomeData(): Promise<HomeData> {
  const [departments, programs, popularCourses, recent, stats] = await Promise.all([
    getHomeDepartmentsCached(),
    getHomeProgramsCached(),
    getPopularCoursesCached(),
    getRecentQuestions({ page: 1 }),
    getHomeStatsCached(),
  ]);

  return {
    departments,
    programs,
    popularCourses,
    recentQuestions: recent.items.slice(0, RECENT_LIMIT),
    stats,
  };
}
