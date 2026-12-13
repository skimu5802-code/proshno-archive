"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileText, LogOut, MailWarning, Menu, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  SearchField,
  type PopularCourseLink,
  type PopularDepartmentLink,
} from "@/components/shared/search-field";
import { getJson, postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

interface SessionUser {
  publicId: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  emailVerifiedAt: string | null;
}

function useSessionUser(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ user: SessionUser }>("/api/v1/auth/me")
      .then((result) => {
        if (active && result.ok && result.data) {
          setUser(result.data.user);
        }
      })
      .catch(() => {
        // Guest or network error: header stays in guest mode.
      });
    return () => {
      active = false;
    };
  }, []);

  return user;
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control text-h3 font-bold text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      <FileText aria-hidden="true" className="size-6 text-primary" />
      <span>{messages.site.nameBn}</span>
    </Link>
  );
}

function AvatarMenu({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onLogout = async (): Promise<void> => {
    setBusy(true);
    await postJson("/api/v1/auth/logout", {});
    router.push("/");
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={messages.nav.accountMenu}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-small font-bold text-primary-contrast focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          <span aria-hidden="true">{initialsFor(user.name)}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block truncate text-body font-semibold text-text">{user.name}</span>
          <span
            lang="en"
            className="block truncate font-latin text-small font-normal text-text-muted"
          >
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">{messages.nav.profile}</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account?tab=history">{messages.nav.downloadHistory}</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={busy}
          onSelect={() => {
            void onLogout();
          }}
        >
          <LogOut aria-hidden="true" />
          {messages.nav.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UnverifiedBanner({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);

  const onResend = async (): Promise<void> => {
    setBusy(true);
    const result = await postJson("/api/v1/auth/resend-verification", { email });
    if (result.ok) {
      toast.success(messages.accountTabs.resendSent);
    } else {
      toast.error(result.error?.message ?? messages.errors.internal);
    }
    setBusy(false);
  };

  return (
    <div className="border-b border-warning/30 bg-warning-soft">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center">
        <p className="inline-flex items-center gap-2 text-small text-warning">
          <MailWarning aria-hidden="true" className="size-4 shrink-0" />
          {messages.accountTabs.unverifiedBanner}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onResend()}
          className="inline-flex min-h-11 items-center rounded-control px-2 text-small font-semibold text-warning underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
        >
          {busy ? messages.form.loading : messages.accountTabs.resend}
        </button>
      </div>
    </div>
  );
}

export function SiteHeader({
  popularDepartments = [],
  popularCourses = [],
}: {
  popularDepartments?: PopularDepartmentLink[];
  popularCourses?: PopularCourseLink[];
}) {
  const user = useSessionUser();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [closedPathname, setClosedPathname] = useState(pathname);
  if (pathname !== closedPathname) {
    setClosedPathname(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  const navLinkClass =
    "inline-flex min-h-11 items-center rounded-control px-2 text-small font-medium text-text transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 bg-bg/85 backdrop-blur",
          scrolled ? "border-b border-border" : "border-b border-transparent",
        )}
      >
        <div className="container-page flex h-14 items-center gap-3 lg:h-16">
          <Logo />

          <div className="hidden min-w-0 flex-1 justify-center md:flex">
            <div className="w-full max-w-[30rem]">
              <SearchField
                variant="header"
                popularDepartments={popularDepartments}
                popularCourses={popularCourses}
              />
            </div>
          </div>

          <nav
            aria-label={messages.nav.mainNav}
            className="ml-auto hidden items-center gap-1 lg:flex"
          >
            <Link href="/" className={navLinkClass}>
              {messages.nav.departments}
            </Link>
            <Link href="/recent" className={navLinkClass}>
              {messages.nav.recent}
            </Link>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
            <button
              type="button"
              aria-label={messages.search.openOverlay}
              onClick={() => setSearchOpen(true)}
              className="inline-flex size-11 items-center justify-center rounded-control border border-border bg-surface text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:hidden"
            >
              <Search aria-hidden="true" className="size-5" />
            </button>
            <ThemeToggle />
            {user ? (
              <AvatarMenu user={user} />
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Button asChild variant="secondary" size="md">
                  <Link href="/login">{messages.nav.login}</Link>
                </Button>
                <Button asChild size="md" className="hidden lg:inline-flex">
                  <Link href="/signup">{messages.nav.signup}</Link>
                </Button>
              </div>
            )}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label={messages.nav.openMenu}
                  className="inline-flex size-11 items-center justify-center rounded-control border border-border bg-surface text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:hidden"
                >
                  <Menu aria-hidden="true" className="size-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 max-w-[85vw]">
                <SheetTitle className="sr-only">{messages.nav.openMenu}</SheetTitle>
                <nav aria-label={messages.nav.mainNav} className="flex flex-col gap-1 p-4 pt-14">
                  <Link href="/" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    {messages.nav.departments}
                  </Link>
                  <Link href="/recent" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    {messages.nav.recent}
                  </Link>
                  <Link href="/about" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    {messages.nav.about}
                  </Link>
                  <Link href="/contact" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    {messages.nav.contact}
                  </Link>
                  {user ? (
                    <>
                      <Link
                        href="/account"
                        className={navLinkClass}
                        onClick={() => setMenuOpen(false)}
                      >
                        {messages.nav.profile}
                      </Link>
                      <Link
                        href="/account?tab=history"
                        className={navLinkClass}
                        onClick={() => setMenuOpen(false)}
                      >
                        {messages.nav.downloadHistory}
                      </Link>
                    </>
                  ) : (
                    <div className="mt-3 flex flex-col gap-2">
                      <Button asChild variant="secondary" className="w-full">
                        <Link href="/login" onClick={() => setMenuOpen(false)}>
                          {messages.nav.login}
                        </Link>
                      </Button>
                      <Button asChild className="w-full">
                        <Link href="/signup" onClick={() => setMenuOpen(false)}>
                          {messages.nav.signup}
                        </Link>
                      </Button>
                    </div>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {user && !user.emailVerifiedAt ? <UnverifiedBanner email={user.email} /> : null}

      {searchOpen ? (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-bg md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={messages.search.label}
        >
          <div className="container-page flex h-14 items-center gap-2">
            <div className="min-w-0 flex-1">
              <SearchField
                variant="overlay"
                autoFocus
                popularDepartments={popularDepartments}
                popularCourses={popularCourses}
                onNavigate={() => setSearchOpen(false)}
              />
            </div>
            <button
              type="button"
              aria-label={messages.search.closeOverlay}
              onClick={() => setSearchOpen(false)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-text focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <p className="sr-only">{messages.search.cancel}</p>
        </div>
      ) : null}
    </>
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur">
      <div className="container-page flex h-14 items-center justify-between gap-3 lg:h-16">
        <Logo />
        <ThemeToggle />
      </div>
    </header>
  );
}
