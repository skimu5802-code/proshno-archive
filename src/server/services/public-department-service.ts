import { cacheLife, cacheTag } from "next/cache";
import * as departments from "@/server/repositories/department-repository";

export interface PopularDepartment {
  slug: string;
  nameBn: string;
  nameEn: string;
}

/** Top active departments for the 404 page (first 6 by sort order). */
export async function getPopularDepartments(limit = 6): Promise<PopularDepartment[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("departments");

  const rows = await departments.listActiveDepartments();
  return rows.slice(0, limit).map((row) => ({
    slug: row.slug,
    nameBn: row.nameBn,
    nameEn: row.nameEn,
  }));
}
