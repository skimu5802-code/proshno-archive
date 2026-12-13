"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DepartmentTile, type DepartmentTileData } from "@/components/public/department-tile";
import { getJson } from "@/lib/api-client";
import { formatYearBn } from "@/lib/format";
import { messages } from "@/lib/messages";

interface ProfileResponse {
  departmentId: string | null;
}

export function YourDepartment({ departments }: { departments: DepartmentTileData[] }) {
  const [profileDepartmentId, setProfileDepartmentId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<ProfileResponse>("/api/v1/account/profile")
      .then((result) => {
        if (active && result.ok && result.data) {
          setProfileDepartmentId(result.data.departmentId);
        }
        if (active) {
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || !profileDepartmentId) {
    return null;
  }

  const department = departments.find((item) => item.slug === profileDepartmentId);
  if (!department) {
    return null;
  }

  return (
    <section aria-labelledby="your-department-title" className="flex flex-col gap-4">
      <h2 id="your-department-title" className="text-h2 font-bold text-text">
        {messages.home.yourDepartmentTitle}: {department.nameBn}
      </h2>
      <DepartmentTile department={department} />
      <ul className="flex flex-wrap gap-2" aria-label={department.nameBn}>
        {[1, 2, 3, 4].map((year) => (
          <li key={year}>
            <Link
              href={`/department/${department.slug}/honours/${year}`}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {formatYearBn(year)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
