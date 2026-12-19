"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";
import type { AdminNavGroup, AdminNavItem } from "@/components/admin/admin-nav";

const DEBOUNCE_MS = 200;
const SPINNER_DELAY_MS = 800;
const SUGGESTION_LIMIT = 8;

const TYPEWRITER_PHRASES = [
  "কোর্স কোড বা নাম খুঁজুন…",
  "পেজ বা কোর্স খুঁজুন…",
  "যেমন: CSE 1101…",
];

interface CourseSuggestion {
  id: string;
  code: string;
  nameBn: string | null;
  nameEn: string | null;
}

type SearchResult =
  | { kind: "nav"; item: AdminNavItem }
  | { kind: "course"; course: CourseSuggestion };

export function AdminQuickSearch({ groups = [] }: { groups?: AdminNavGroup[] }) {
  const router = useRouter();
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const desktopInputId = `admin-quick-search-${baseId}`;
  const mobileInputId = `${desktopInputId}-mobile`;
  const desktopListId = `${desktopInputId}-list`;
  const mobileListId = `${mobileInputId}-list`;
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [placeholderText, setPlaceholderText] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<CourseSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const allNavItems = groups.flatMap((group) => group.items);

  const normalizedQuery = query.trim();
  const lowerQuery = normalizedQuery.toLowerCase();

  const navResults: AdminNavItem[] =
    lowerQuery.length === 0
      ? allNavItems.slice(0, 8)
      : allNavItems
          .filter((item) => item.label.toLowerCase().includes(lowerQuery))
          .slice(0, 6);

  const courseResults: CourseSuggestion[] =
    normalizedQuery.length >= 2 ? courses.slice(0, SUGGESTION_LIMIT) : [];

  const combined: SearchResult[] = [
    ...navResults.map((item) => ({ kind: "nav" as const, item })),
    ...courseResults.map((course) => ({ kind: "course" as const, course })),
  ];

  // Course search (debounced)
  useEffect(() => {
    if (normalizedQuery.length < 2) {
      setCourses([]);
      setLoading(false);
      setShowSpinner(false);
      setError(null);
      return;
    }

    let cancelled = false;
    let spinnerTimer: ReturnType<typeof setTimeout> | undefined;

    const debounceTimer = setTimeout(() => {
      spinnerTimer = setTimeout(() => {
        if (!cancelled) {
          setShowSpinner(true);
        }
      }, SPINNER_DELAY_MS);

      const params = new URLSearchParams({
        search: normalizedQuery,
        page: "1",
        pageSize: String(SUGGESTION_LIMIT),
      });

      void (async () => {
        const result = await getJson<{ rows: CourseSuggestion[] }>(
          `/api/v1/admin/courses?${params.toString()}`,
        );
        if (cancelled) {
          return;
        }
        if (!result.ok || !result.data) {
          setError(result.error?.message ?? messages.adminNav.quickSearchError);
          setCourses([]);
        } else {
          setCourses(result.data.rows.slice(0, SUGGESTION_LIMIT));
        }
        setLoading(false);
        setShowSpinner(false);
        if (spinnerTimer) {
          clearTimeout(spinnerTimer);
        }
      })();
    }, DEBOUNCE_MS);

    setLoading(true);
    setError(null);
    setShowSpinner(false);

    return () => {
      cancelled = true;
      clearTimeout(debounceTimer);
      if (spinnerTimer) {
        clearTimeout(spinnerTimer);
      }
    };
  }, [normalizedQuery]);

  // Typewriter placeholder animation
  useEffect(() => {
    let phraseIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const current = TYPEWRITER_PHRASES[phraseIndex];
      if (!deleting) {
        charIndex += 1;
        setPlaceholderText(current.slice(0, charIndex));
        if (charIndex === current.length) {
          deleting = true;
          timer = setTimeout(tick, 1400);
          return;
        }
      } else {
        charIndex -= 1;
        setPlaceholderText(current.slice(0, charIndex));
        if (charIndex === 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % TYPEWRITER_PHRASES.length;
        }
      }
      timer = setTimeout(tick, deleting ? 45 : 90);
    };

    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, []);

  // ⌘K / Ctrl+K focuses the search box
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (window.matchMedia("(min-width: 768px)").matches) {
          desktopInputRef.current?.focus();
        } else {
          setMobileOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown as unknown as EventListener);
    return () => window.removeEventListener("keydown", onKeyDown as unknown as EventListener);
  }, []);

  const goToResults = (term = normalizedQuery) => {
    const value = term.trim();
    if (!value) {
      return;
    }
    setOpen(false);
    setMobileOpen(false);
    router.push(`/admin/courses?search=${encodeURIComponent(value)}`);
  };

  const selectResult = (result: SearchResult) => {
    if (result.kind === "nav") {
      setOpen(false);
      setMobileOpen(false);
      setQuery("");
      router.push(result.item.href);
      return;
    }
    goToResults(result.course.code);
  };

  const onInputChange = (value: string) => {
    setQuery(value);
    setOpen(true);
    setActiveIndex(-1);
    if (value.trim().length < 2) {
      setCourses([]);
      setLoading(false);
      setShowSpinner(false);
      setError(null);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (combined.length === 0) {
        return;
      }
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (event.key === "ArrowDown") {
          return current >= combined.length - 1 ? 0 : current + 1;
        }
        return current <= 0 ? combined.length - 1 : current - 1;
      });
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = combined[activeIndex];
      if (selected) {
        selectResult(selected);
      } else {
        goToResults();
      }
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const renderSuggestions = (listId: string) => {
    if (!open) {
      return null;
    }

    const hasNav = navResults.length > 0;
    const hasCourses = courseResults.length > 0;
    const showLoading = loading && showSpinner && normalizedQuery.length >= 2;
    const showEmpty =
      !loading &&
      !error &&
      normalizedQuery.length >= 2 &&
      courseResults.length === 0 &&
      navResults.length === 0;

    if (!hasNav && !hasCourses && !showLoading && !error && !showEmpty) {
      return null;
    }

    return (
      <div
        className="absolute inset-x-0 top-full z-50 mt-1 max-h-[55dvh] overflow-y-auto rounded-card border border-border bg-bg shadow-2"
        id={listId}
        role="listbox"
        aria-label={messages.adminNav.quickSearchResults}
      >
        {hasNav ? (
          <div className="py-1">
            <p className="px-3 pt-1 pb-0.5 text-caption font-semibold text-text-muted">
              পেজ
            </p>
            {navResults.map((item, index) => {
              const Icon = item.icon;
              const globalIndex = index;
              return (
                <div
                  key={`nav-${item.key}`}
                  id={`${listId}-nav-${index}`}
                  role="option"
                  aria-selected={globalIndex === activeIndex}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center gap-3 px-3 py-1.5",
                    globalIndex === activeIndex ? "bg-primary-soft" : "hover:bg-surface",
                  )}
                  onMouseEnter={() => setActiveIndex(globalIndex)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectResult({ kind: "nav", item });
                  }}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
                  <span className="min-w-0 flex-1 truncate text-small font-medium text-text">
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className="shrink-0 text-caption text-warning">
                      {new Intl.NumberFormat("bn-BD").format(item.badge)}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {hasNav && hasCourses ? <div className="border-t border-border" /> : null}

        {hasCourses ? (
          <div className="py-1">
            <p className="px-3 pt-1 pb-0.5 text-caption font-semibold text-text-muted">
              {messages.adminNav.quickSearchResults}
            </p>
            {courseResults.map((course, index) => {
              const globalIndex = navResults.length + index;
              return (
                <div
                  key={course.id}
                  id={`${listId}-course-${index}`}
                  role="option"
                  aria-selected={globalIndex === activeIndex}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center gap-3 px-3 py-1.5",
                    globalIndex === activeIndex ? "bg-primary-soft" : "hover:bg-surface",
                  )}
                  onMouseEnter={() => setActiveIndex(globalIndex)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectResult({ kind: "course", course });
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span
                      lang={course.nameBn ? "bn" : "en"}
                      className="block truncate text-small font-medium text-text"
                    >
                      {course.nameBn ?? course.nameEn ?? course.code}
                    </span>
                    {course.nameBn && course.nameEn ? (
                      <span lang="en" className="block truncate text-caption text-text-muted">
                        {course.nameEn}
                      </span>
                    ) : null}
                  </span>
                  <span lang="en" className="shrink-0 font-latin text-small text-text-muted">
                    {course.code}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}

        {showLoading ? (
          <p role="status" className="flex items-center gap-2 px-3 py-3 text-small text-text-muted">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            {messages.adminNav.quickSearchLoading}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="px-3 py-3 text-small text-danger">
            {error}
          </p>
        ) : null}
        {showEmpty ? (
          <p role="status" className="px-3 py-3 text-small text-text-muted">
            {messages.adminNav.quickSearchNoResults}
          </p>
        ) : null}
      </div>
    );
  };

  const renderSearchField = (inputId: string, listId: string, mobile = false) => {
    const hasList = open && combined.length > 0;
    let activeOption: string | undefined;
    if (hasList && activeIndex >= 0) {
      const activeResult = combined[activeIndex];
      if (activeResult?.kind === "nav") {
        const idx = navResults.indexOf(activeResult.item);
        activeOption = `${listId}-nav-${idx}`;
      } else if (activeResult?.kind === "course") {
        const idx = courseResults.indexOf(activeResult.course);
        activeOption = `${listId}-course-${idx}`;
      }
    }

    return (
      <div className="relative w-full">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            const selected = combined[activeIndex];
            if (selected) {
              selectResult(selected);
            } else {
              goToResults();
            }
          }}
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-text-muted"
          />
          <Input
            ref={mobile ? mobileInputRef : desktopInputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-label={messages.adminNav.quickSearch}
            aria-autocomplete="list"
            aria-expanded={hasList}
            aria-controls={hasList ? listId : undefined}
            aria-activedescendant={activeOption}
            autoComplete="off"
            inputMode="search"
            placeholder={placeholderText || messages.adminNav.quickSearchPlaceholder}
            value={query}
            onChange={(event) => onInputChange(event.target.value)}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={onKeyDown}
            className="pr-24 pl-9"
          />
          {!query ? (
            <kbd className="pointer-events-none absolute top-1/2 right-12 z-10 hidden -translate-y-1/2 rounded-control border border-border bg-surface px-1.5 py-0.5 text-caption font-medium text-text-muted lg:inline">
              ⌘K
            </kbd>
          ) : null}
          {query ? (
            <button
              type="button"
              aria-label={messages.adminNav.quickSearchClear}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setQuery("");
                setOpen(true);
                setActiveIndex(-1);
                setCourses([]);
                setLoading(false);
                setShowSpinner(false);
                setError(null);
                (mobile ? mobileInputRef : desktopInputRef).current?.focus();
              }}
              className="absolute top-1/2 right-11 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
          <Button
            type="submit"
            size="icon"
            variant="ghost"
            aria-label={messages.adminNav.quickSearchSubmit}
            disabled={!normalizedQuery}
            className="absolute top-1/2 right-0 z-10 -translate-y-1/2"
          >
            <Search aria-hidden="true" className="size-4" />
          </Button>
        </form>
        {renderSuggestions(listId)}
      </div>
    );
  };

  return (
    <>
      <div className="hidden w-64 md:block lg:w-80">
        {renderSearchField(desktopInputId, desktopListId)}
      </div>
      <div className="md:hidden">
        <Sheet
          open={mobileOpen}
          onOpenChange={(value) => {
            setMobileOpen(value);
            if (!value) {
              setOpen(false);
            }
          }}
        >
          <SheetTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={messages.adminNav.quickSearch}
            >
              <Search aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="gap-4 px-4 pb-6">
            <SheetHeader className="px-0 pt-0">
              <SheetTitle>{messages.adminNav.quickSearch}</SheetTitle>
            </SheetHeader>
            {renderSearchField(mobileInputId, mobileListId, true)}
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}