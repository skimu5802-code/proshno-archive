"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock3, Loader2, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeQuery } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

export interface SearchSuggestionCourse {
  code: string;
  slug: string;
  nameBn: string | null;
  nameEn: string | null;
}

export interface SearchSuggestionDepartment {
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface SearchSuggestionQuestion {
  slug: string;
  courseCode: string;
  courseNameBn: string | null;
  examYear: number;
  sessionLabel: string | null;
  departmentNameBn: string | null;
}

export interface SearchSuggestionsData {
  courses: SearchSuggestionCourse[];
  departments: SearchSuggestionDepartment[];
  questions: SearchSuggestionQuestion[];
}

export interface PopularDepartmentLink {
  slug: string;
  nameBn: string;
}

export interface PopularCourseLink {
  code: string;
  slug: string;
}

type SearchVariant = "hero" | "header" | "overlay";

interface SearchOption {
  id: string;
  href: string;
  group: "courses" | "departments" | "questions";
  primary: string;
  secondary: string | null;
  code: string | null;
}

const RECENTS_KEY = "proshno-search-recents";
const MAX_RECENTS = 5;
const DEBOUNCE_MS = 200;
const SPINNER_DELAY_MS = 300;

function readRecents(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === "string").slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
}

function writeRecents(recents: string[]): void {
  try {
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify(recents.slice(0, MAX_RECENTS)));
  } catch {
    // Storage unavailable (private mode); recents are best-effort only.
  }
}

function buildOptions(data: SearchSuggestionsData): SearchOption[] {
  const options: SearchOption[] = [];
  for (const course of data.courses) {
    options.push({
      id: `course-${course.slug}`,
      href: `/course/${course.slug}`,
      group: "courses",
      primary: course.nameBn ?? course.nameEn ?? course.code,
      secondary: course.nameEn && course.nameBn ? course.nameEn : null,
      code: course.code,
    });
  }
  for (const department of data.departments) {
    options.push({
      id: `department-${department.slug}`,
      href: `/department/${department.slug}`,
      group: "departments",
      primary: department.nameBn,
      secondary: department.nameEn,
      code: null,
    });
  }
  for (const question of data.questions) {
    const context = [question.departmentNameBn, String(question.examYear), question.sessionLabel]
      .filter(Boolean)
      .join(" · ");
    options.push({
      id: `question-${question.slug}`,
      href: `/question/${question.slug}`,
      group: "questions",
      primary: question.courseNameBn ?? question.courseCode,
      secondary: context || null,
      code: question.courseCode,
    });
  }
  return options;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const needle = normalizeQuery(query).toLowerCase();
  if (!needle) {
    return <>{text}</>;
  }
  const index = text.toLowerCase().indexOf(needle);
  if (index < 0) {
    return <>{text}</>;
  }
  return (
    <>
      {text.slice(0, index)}
      <mark className="bg-primary-soft text-primary">
        {text.slice(index, index + needle.length)}
      </mark>
      {text.slice(index + needle.length)}
    </>
  );
}

export function SearchField({
  variant = "hero",
  popularDepartments = [],
  popularCourses = [],
  autoFocus = false,
  onNavigate,
}: {
  variant?: SearchVariant;
  popularDepartments?: PopularDepartmentLink[];
  popularCourses?: PopularCourseLink[];
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const inputId = `search-${baseId}`;
  const listboxId = `search-listbox-${baseId}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinnerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);
  const [error, setError] = useState(false);
  const [data, setData] = useState<SearchSuggestionsData | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recents, setRecents] = useState<string[]>(() => readRecents());

  const options = data ? buildOptions(data) : [];
  const hasResults = options.length > 0;
  const normalizedQuery = normalizeQuery(query);
  const showEmptyState = open && normalizedQuery.length > 0 && !loading && !error && !hasResults;

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/") {
        return;
      }
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if (isTyping) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (spinnerRef.current) {
        clearTimeout(spinnerRef.current);
      }
      abortRef.current?.abort();
    };
  }, []);

  const saveRecent = useCallback((value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    setRecents((current) => {
      const next = [trimmed, ...current.filter((item) => item !== trimmed)].slice(0, MAX_RECENTS);
      writeRecents(next);
      return next;
    });
  }, []);

  const navigateTo = useCallback(
    (href: string, recentValue?: string) => {
      if (recentValue) {
        saveRecent(recentValue);
      }
      setOpen(false);
      onNavigate?.();
      router.push(href);
    },
    [onNavigate, router, saveRecent],
  );

  const runSearch = useCallback(async (value: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(false);
    if (spinnerRef.current) {
      clearTimeout(spinnerRef.current);
    }
    spinnerRef.current = setTimeout(() => setShowSpinner(true), SPINNER_DELAY_MS);

    try {
      const response = await fetch(`/api/v1/search/suggestions?q=${encodeURIComponent(value)}`, {
        signal: controller.signal,
      });
      const payload = (await response.json()) as {
        data?: SearchSuggestionsData;
        error?: { message?: string };
      };
      if (!response.ok || !payload.data) {
        throw new Error(payload.error?.message ?? "search failed");
      }
      if (controller.signal.aborted) {
        return;
      }
      setData(payload.data);
      setActiveIndex(-1);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      if (!controller.signal.aborted) {
        setError(true);
        setData(null);
      }
    } finally {
      if (spinnerRef.current) {
        clearTimeout(spinnerRef.current);
      }
      setShowSpinner(false);
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const onInputChange = (value: string) => {
    setQuery(value);
    setOpen(true);
    setActiveIndex(-1);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    const normalized = normalizeQuery(value);
    if (normalized.length < 1) {
      abortRef.current?.abort();
      setData(null);
      setLoading(false);
      setShowSpinner(false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      void runSearch(normalized);
    }, DEBOUNCE_MS);
  };

  const onClear = () => {
    setQuery("");
    setData(null);
    setError(false);
    setActiveIndex(-1);
    abortRef.current?.abort();
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    inputRef.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!hasResults) {
        return;
      }
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (event.key === "ArrowDown") {
          return current >= options.length - 1 ? 0 : current + 1;
        }
        return current <= 0 ? options.length - 1 : current - 1;
      });
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = activeIndex >= 0 ? options[activeIndex] : undefined;
      if (selected) {
        navigateTo(selected.href, query);
        return;
      }
      const target = normalizeQuery(query);
      if (target) {
        navigateTo(`/search?q=${encodeURIComponent(target)}`, target);
      }
      return;
    }
    if (event.key === "Escape") {
      if (open) {
        setOpen(false);
        setActiveIndex(-1);
      } else {
        onClear();
      }
    }
  };

  const removeRecent = (value: string) => {
    setRecents((current) => {
      const next = current.filter((item) => item !== value);
      writeRecents(next);
      return next;
    });
  };

  const clearRecents = () => {
    setRecents([]);
    writeRecents([]);
  };

  const activeDescendant =
    open && activeIndex >= 0 && options[activeIndex]
      ? `${listboxId}-${options[activeIndex].id}`
      : undefined;

  const groupLabel = (group: SearchOption["group"]) =>
    group === "courses"
      ? messages.search.groupCourses
      : group === "departments"
        ? messages.search.groupDepartments
        : messages.search.groupQuestions;

  const renderGroup = (group: SearchOption["group"]) => {
    const groupOptions = options
      .map((option, index) => ({ option, index }))
      .filter((entry) => entry.option.group === group);
    if (groupOptions.length === 0) {
      return null;
    }
    return (
      <div key={group} role="group" aria-labelledby={`${listboxId}-label-${group}`}>
        <p
          id={`${listboxId}-label-${group}`}
          className="px-3 pt-3 pb-1 text-caption font-semibold text-text-muted"
        >
          {groupLabel(group)}
        </p>
        <ul>
          {groupOptions.map(({ option, index }) => (
            <li
              key={option.id}
              id={`${listboxId}-${option.id}`}
              role="option"
              aria-selected={index === activeIndex}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2",
                index === activeIndex ? "bg-primary-soft" : "hover:bg-surface",
              )}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                navigateTo(option.href, query);
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body text-text">
                  <HighlightedText text={option.primary} query={query} />
                </span>
                {option.secondary ? (
                  <span className="block truncate text-small text-text-muted">
                    {option.secondary}
                  </span>
                ) : null}
              </span>
              {option.code ? (
                <Badge variant="primary">
                  <span lang="en" className="font-latin tabular-nums">
                    {option.code}
                  </span>
                </Badge>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        {messages.search.label}
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-text-muted"
        />
        <Input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendant}
          aria-autocomplete="list"
          autoComplete="off"
          inputMode="search"
          placeholder={messages.search.placeholder}
          value={query}
          onChange={(event) => onInputChange(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 120);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "pr-20 pl-10",
            variant === "hero" && "h-14 rounded-panel text-body shadow-1",
            variant === "header" && "h-10",
            variant === "overlay" && "h-12",
          )}
        />
        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
          {showSpinner ? (
            <Loader2 aria-hidden="true" className="size-5 animate-spin text-primary" />
          ) : null}
          {query ? (
            <button
              type="button"
              aria-label={messages.search.clear}
              onMouseDown={(event) => event.preventDefault()}
              onClick={onClear}
              className="inline-flex size-11 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          ) : variant === "header" ? (
            <kbd
              aria-hidden="true"
              className="hidden rounded-control border border-border bg-surface px-1.5 py-0.5 font-latin text-caption text-text-muted lg:inline-block"
            >
              /
            </kbd>
          ) : null}
        </div>
      </div>

      {open ? (
        <div
          className={cn(
            "absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-panel border border-border bg-bg shadow-2",
            variant === "overlay" && "relative mt-3 max-h-none shadow-none",
          )}
        >
          {normalizedQuery.length === 0 ? (
            <div className="flex flex-col gap-4 p-3">
              {recents.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <p className="text-caption font-semibold text-text-muted">
                      {messages.search.recentTitle}
                    </p>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={clearRecents}
                      className="inline-flex min-h-11 items-center rounded-control px-2 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {messages.search.clearRecents}
                    </button>
                  </div>
                  <ul className="mt-1 flex flex-col">
                    {recents.map((recent) => (
                      <li key={recent} className="flex items-center gap-1">
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setQuery(recent);
                            setOpen(true);
                            onInputChange(recent);
                          }}
                          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-left text-body text-text hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Clock3 aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
                          <span className="truncate">{recent}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`${messages.search.removeRecent}: ${recent}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => removeRecent(recent)}
                          className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <X aria-hidden="true" className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {popularDepartments.length > 0 ? (
                <div>
                  <p className="px-1 text-caption font-semibold text-text-muted">
                    {messages.search.popularDepartments}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {popularDepartments.map((department) => (
                      <li key={department.slug}>
                        <Link
                          href={`/department/${department.slug}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => onNavigate?.()}
                          className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          {department.nameBn}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : error ? (
            <div className="flex flex-col items-start gap-3 p-4" role="alert">
              <p className="text-body text-text">{messages.search.networkError}</p>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void runSearch(normalizedQuery)}
              >
                {messages.search.retry}
              </Button>
            </div>
          ) : loading && !data ? (
            <p className="flex items-center gap-2 p-4 text-body text-text-muted" aria-live="polite">
              <Loader2 aria-hidden="true" className="size-5 animate-spin text-primary" />
              {messages.search.searching}
            </p>
          ) : hasResults ? (
            <div className="pb-2">
              <div id={listboxId} role="listbox" aria-label={messages.search.label}>
                {renderGroup("courses")}
                {renderGroup("departments")}
                {renderGroup("questions")}
              </div>
              <div className="border-t border-border px-3 pt-2">
                <Link
                  href={`/search?q=${encodeURIComponent(normalizedQuery)}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() =>
                    navigateTo(`/search?q=${encodeURIComponent(normalizedQuery)}`, normalizedQuery)
                  }
                  className="inline-flex min-h-11 items-center gap-1 rounded-control text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {messages.search.seeAllResults}
                </Link>
              </div>
            </div>
          ) : showEmptyState ? (
            <div className="flex flex-col items-start gap-3 p-4">
              <p className="text-body text-text">{messages.search.noResults}</p>
              {popularCourses.length > 0 ? (
                <ul className="flex flex-wrap gap-2" aria-label={messages.home.popularLabel}>
                  {popularCourses.map((course) => (
                    <li key={course.slug}>
                      <Link
                        href={`/course/${course.slug}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => onNavigate?.()}
                        className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      >
                        <span lang="en" className="font-latin tabular-nums">
                          {course.code}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Link
                href="/"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onNavigate?.()}
                className="inline-flex min-h-11 items-center rounded-control text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary"
              >
                {messages.search.browseDepartments}
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
