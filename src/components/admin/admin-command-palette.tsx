"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Search, type LucideIcon } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { getJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";
import type { AdminNavGroup } from "@/components/admin/admin-nav";

interface CourseSuggestion {
  id: string;
  code: string;
  nameBn: string | null;
  nameEn: string | null;
}

interface CourseSearchResult {
  rows: CourseSuggestion[];
}

export function AdminCommandPalette({ groups }: { groups: AdminNavGroup[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState<CourseSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown as unknown as EventListener);
    return () => window.removeEventListener("keydown", onKeyDown as unknown as EventListener);
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setCourses([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({ search: term, page: "1", pageSize: "8" });
      void (async () => {
        const result = await getJson<CourseSearchResult>(`/api/v1/admin/courses?${params.toString()}`);
        if (cancelled) return;
        if (result.ok && result.data) {
          setCourses(result.data.rows.slice(0, 8));
        } else {
          setCourses([]);
        }
        setLoading(false);
      })();
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const runCommand = (callback: () => void) => {
    setOpen(false);
    setQuery("");
    callback();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-control border border-border bg-bg px-3 py-1.5 text-small text-text-muted transition-colors hover:bg-surface hover:text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:inline-flex"
        aria-label={messages.adminNav.quickSearch}
      >
        <Search aria-hidden="true" className="size-4" />
        <span className="hidden lg:inline">{messages.adminNav.quickSearch}</span>
        <kbd className="ml-1 hidden rounded-control border border-border bg-surface px-1.5 py-0.5 text-caption font-medium lg:inline">
          ⌘K
        </kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder={messages.adminNav.quickSearchPlaceholder}
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>
            {loading ? messages.adminNav.quickSearchLoading : messages.adminNav.quickSearchNoResults}
          </CommandEmpty>
          {groups.map((group) => (
            <CommandGroup key={group.key} heading={group.label}>
              {group.items.map((item) => {
                const Icon = item.icon as LucideIcon;
                return (
                  <CommandItem
                    key={item.key}
                    value={`${group.label} ${item.label}`}
                    onSelect={() => runCommand(() => router.push(item.href))}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    <span className="truncate">{item.label}</span>
                    {item.badge && item.badge > 0 ? (
                      <span className="ml-auto text-caption text-warning">
                        {new Intl.NumberFormat("bn-BD").format(item.badge)}
                      </span>
                    ) : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ))}
          {courses.length > 0 ? (
            <>
              <CommandSeparator />
              <CommandGroup heading={messages.adminNav.quickSearchResults}>
                {courses.map((course) => (
                  <CommandItem
                    key={course.id}
                    value={`${course.code} ${course.nameBn ?? ""} ${course.nameEn ?? ""}`}
                    onSelect={() =>
                      runCommand(() => router.push(`/admin/courses?search=${encodeURIComponent(course.code)}`))
                    }
                  >
                    <LayoutDashboard aria-hidden="true" className="size-4" />
                    <span className="min-w-0 flex-1 truncate">
                      {course.nameBn ?? course.nameEn ?? course.code}
                    </span>
                    <span className="shrink-0 font-latin text-caption text-text-muted">{course.code}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  );
}