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

const DEBOUNCE_MS = 200;
const SPINNER_DELAY_MS = 800;
const SUGGESTION_LIMIT = 8;

interface CourseSuggestion {
  id: string;
  code: string;
  nameBn: string | null;
  nameEn: string | null;
}

interface CourseSearchResult {
  rows: CourseSuggestion[];
}

export function AdminQuickSearch() {
  const router = useRouter();
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const desktopInputId = `admin-quick-search-${baseId}`;
  const mobileInputId = `${desktopInputId}-mobile`;
  const desktopListId = `${desktopInputId}-list`;
  const mobileListId = `${mobileInputId}-list`;
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<CourseSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const normalizedQuery = query.trim();
  const showResults =
    open &&
    normalizedQuery.length >= 2 &&
    (!loading || showSpinner || suggestions.length > 0 || error !== null);

  useEffect(() => {
    if (normalizedQuery.length < 2) {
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
        const result = await getJson<CourseSearchResult>(
          `/api/v1/admin/courses?${params.toString()}`,
        );
        if (cancelled) {
          return;
        }
        if (!result.ok || !result.data) {
          setError(result.error?.message ?? messages.adminNav.quickSearchError);
          setSuggestions([]);
        } else {
          setSuggestions(result.data.rows.slice(0, SUGGESTION_LIMIT));
        }
        setLoading(false);
        setShowSpinner(false);
        if (spinnerTimer) {
          clearTimeout(spinnerTimer);
        }
      })();
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(debounceTimer);
      if (spinnerTimer) {
        clearTimeout(spinnerTimer);
      }
    };
  }, [normalizedQuery]);

  const goToResults = (term = normalizedQuery) => {
    const value = term.trim();
    if (!value) {
      return;
    }
    setOpen(false);
    setMobileOpen(false);
    router.push(`/admin/courses?search=${encodeURIComponent(value)}`);
  };

  const selectSuggestion = (suggestion: CourseSuggestion) => {
    goToResults(suggestion.code);
  };

  const onInputChange = (value: string) => {
    const nextNormalizedQuery = value.trim();
    setQuery(value);
    setOpen(true);
    if (nextNormalizedQuery === normalizedQuery) {
      return;
    }
    setActiveIndex(-1);
    setSuggestions([]);
    setLoading(nextNormalizedQuery.length >= 2);
    setError(null);
    setShowSpinner(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (suggestions.length === 0) {
        return;
      }
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (event.key === "ArrowDown") {
          return current >= suggestions.length - 1 ? 0 : current + 1;
        }
        return current <= 0 ? suggestions.length - 1 : current - 1;
      });
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = suggestions[activeIndex];
      goToResults(selected?.code ?? normalizedQuery);
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const renderSuggestions = (listId: string) => {
    if (!showResults) {
      return null;
    }

    return (
      <div
        className="absolute inset-x-0 top-full z-50 mt-1 max-h-[50dvh] overflow-y-auto rounded-card border border-border bg-bg shadow-2"
      >
        {suggestions.length > 0 ? (
          <div id={listId} role="listbox" aria-label={messages.adminNav.quickSearchResults}>
            {suggestions.map((suggestion, index) => (
              <div
                key={suggestion.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={cn(
                   "flex min-h-10 cursor-pointer items-center gap-3 border-b border-border px-3 py-1.5 last:border-b-0",
                  index === activeIndex ? "bg-primary-soft" : "hover:bg-surface",
                )}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectSuggestion(suggestion);
                }}
              >
                <span className="min-w-0 flex-1">
                  <span
                    lang={suggestion.nameBn ? "bn" : "en"}
                    className="block truncate text-small font-medium text-text"
                  >
                    {suggestion.nameBn ?? suggestion.nameEn ?? suggestion.code}
                  </span>
                  {suggestion.nameBn && suggestion.nameEn ? (
                    <span lang="en" className="block truncate text-caption text-text-muted">
                      {suggestion.nameEn}
                    </span>
                  ) : null}
                </span>
                <span lang="en" className="shrink-0 font-latin text-small text-text-muted">
                  {suggestion.code}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {loading && showSpinner ? (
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
        {!loading && !error && suggestions.length === 0 ? (
          <p role="status" className="px-3 py-3 text-small text-text-muted">
            {messages.adminNav.quickSearchNoResults}
          </p>
        ) : null}
      </div>
    );
  };

  const renderSearchField = (inputId: string, listId: string, mobile = false) => {
    const hasList = showResults && suggestions.length > 0;
    const activeOption = hasList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined;

    return (
      <div className="relative w-full">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            const selected = suggestions[activeIndex];
            goToResults(selected?.code ?? normalizedQuery);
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
            placeholder={messages.adminNav.quickSearchPlaceholder}
            value={query}
            onChange={(event) => onInputChange(event.target.value)}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={onKeyDown}
            className="pr-12 pl-9"
          />
          {query ? (
            <button
              type="button"
              aria-label={messages.adminNav.quickSearchClear}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setQuery("");
                setOpen(true);
                setActiveIndex(-1);
                setSuggestions([]);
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
      <div className="hidden w-56 md:block lg:w-72">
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
