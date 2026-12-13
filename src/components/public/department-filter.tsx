"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DepartmentTile, type DepartmentTileData } from "@/components/public/department-tile";
import { messages } from "@/lib/messages";

export function DepartmentFilter({ departments }: { departments: DepartmentTileData[] }) {
  const [filter, setFilter] = useState("");

  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) {
      return departments;
    }
    return departments.filter(
      (department) =>
        department.nameBn.toLowerCase().includes(term) ||
        department.nameEn.toLowerCase().includes(term) ||
        department.code.toLowerCase().includes(term) ||
        department.slug.toLowerCase().includes(term),
    );
  }, [departments, filter]);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative max-w-md">
        <label htmlFor="home-department-filter" className="sr-only">
          {messages.home.departmentFilterLabel}
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-text-muted"
        />
        <Input
          id="home-department-filter"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder={messages.home.departmentFilterPlaceholder}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="pl-10"
        />
      </div>

      {visible.length === 0 ? (
        <p className="text-body text-text-muted" role="status">
          {messages.home.departmentFilterEmpty}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {visible.map((department) => (
            <li key={department.slug}>
              <DepartmentTile department={department} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
