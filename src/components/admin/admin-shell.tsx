"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Search,
  Upload,
  User,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { LogoutButton } from "@/components/account/logout-button";
import {
  getAdminNavGroups,
  isNavItemActive,
  type AdminNavItem,
} from "@/components/admin/admin-nav";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const SIDEBAR_STORAGE_KEY = "admin-sidebar-collapsed";

interface AdminShellUser {
  name: string;
  email: string;
  role: "super_admin" | "content_manager";
}

function useSidebarCollapsed(): [boolean, () => void] {
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [collapsed, setCollapsed] = React.useState<boolean | null>(null);
  const resolvedCollapsed =
    collapsed ?? (mounted && window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");

  const toggle = React.useCallback(() => {
    setCollapsed((prev) => {
      const next = !(prev ?? window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  }, []);

  return [resolvedCollapsed, toggle];
}

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: AdminNavItem;
  active: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const content = (
    <>
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      {!collapsed ? <span className="flex-1 truncate">{item.label}</span> : null}
      {item.badge !== undefined && item.badge > 0 ? (
        <Badge
          variant="warning"
          className={cn(collapsed && "absolute top-1 right-1 h-4 px-1 text-[10px]")}
        >
          {new Intl.NumberFormat("bn-BD").format(item.badge)}
        </Badge>
      ) : null}
    </>
  );

  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        collapsed && "justify-center px-0",
        active ? "bg-primary-soft text-primary" : "text-text hover:bg-surface",
      )}
    >
      {content}
    </Link>
  );

  if (!collapsed) {
    return link;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}

function AvatarMenu({ user }: { user: AdminShellUser }) {
  const { resolvedTheme, setTheme } = useTheme();
  const initial = user.name.trim().charAt(0) || "•";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={messages.adminNav.profile}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-contrast focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          <span aria-hidden="true" className="text-body font-semibold">
            {initial}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-1">
          <span className="truncate font-semibold">{user.name}</span>
          <span className="truncate text-small font-normal text-text-muted" lang="en">
            {user.email}
          </span>
          <Badge
            variant={user.role === "super_admin" ? "primary" : "neutral"}
            className="mt-1 w-fit"
          >
            {messages.adminRoles[user.role]}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <User aria-hidden="true" className="size-4" />
            {messages.adminNav.profile}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {messages.adminNav.theme}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <span>
            <LogOut aria-hidden="true" className="size-4" />
            <LogoutButton />
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SheetNavList({
  items,
  pathname,
  onNavigate,
}: {
  items: AdminNavItem[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => (
        <li key={item.key}>
          <NavLink
            item={item}
            active={isNavItemActive(item.href, pathname)}
            onNavigate={onNavigate}
          />
        </li>
      ))}
    </ul>
  );
}

export function AdminShell({
  user,
  reviewCount,
  title,
  children,
}: {
  user: AdminShellUser;
  reviewCount?: number;
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const searchParams = useSearchParams();
  const focusMode = searchParams.get("focus") === "1";
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const [contentSheetOpen, setContentSheetOpen] = React.useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = React.useState(false);

  const groups = getAdminNavGroups(user.role, reviewCount);
  const allItems = groups.flatMap((g) => g.items);
  const contentItems = groups.find((g) => g.key === "content")?.items ?? [];
  const moreItems = groups
    .filter((g) => g.key === "users" || g.key === "system")
    .flatMap((g) => g.items);

  const bottomItems: {
    key: string;
    label: string;
    href: string;
    icon: typeof LayoutDashboard;
    raised?: boolean;
  }[] = [
    { key: "dashboard", label: messages.adminNav.dashboard, href: "/admin", icon: LayoutDashboard },
    {
      key: "questions",
      label: messages.adminNav.questions,
      href: "/admin/questions",
      icon: BookOpen,
    },
    {
      key: "upload",
      label: messages.adminNav.upload,
      href: "/admin/questions/new",
      icon: Upload,
      raised: true,
    },
  ];

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh bg-surface text-text">
        {/* Large: sidebar 264 / 72 */}
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-bg lg:flex",
            collapsed ? "w-[72px]" : "w-[264px]",
          )}
        >
          <div className="flex h-16 items-center gap-2 border-b border-border px-3">
            {!collapsed ? (
              <Link href="/admin" className="flex min-w-0 flex-1 items-center gap-2 px-2">
                <span className="truncate text-h3 font-bold">{messages.admin.title}</span>
              </Link>
            ) : (
              <span className="flex-1" />
            )}
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? messages.adminNav.expand : messages.adminNav.collapse}
              aria-expanded={!collapsed}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted transition-colors hover:bg-surface hover:text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {collapsed ? (
                <ChevronRight aria-hidden="true" className="size-5" />
              ) : (
                <ChevronLeft aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>
          <nav aria-label={messages.adminNav.menu} className="flex-1 overflow-y-auto p-2">
            {groups.map((group) => (
              <div key={group.key} className="mb-4">
                {!collapsed ? (
                  <p className="px-3 pt-2 pb-1 text-caption font-semibold text-text-muted">
                    {group.label}
                  </p>
                ) : null}
                <ul className="flex flex-col gap-1">
                  {group.items.map((item) => (
                    <li key={item.key}>
                      <NavLink
                        item={item}
                        active={isNavItemActive(item.href, pathname)}
                        collapsed={collapsed}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Medium: icon rail 72 */}
        <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r border-border bg-bg md:flex lg:hidden">
          <div className="flex h-16 items-center justify-center border-b border-border">
            <Link
              href="/admin"
              aria-label={messages.admin.title}
              className="inline-flex size-11 items-center justify-center rounded-control text-h3 font-bold focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {messages.admin.title.charAt(0)}
            </Link>
          </div>
          <nav aria-label={messages.adminNav.menu} className="flex-1 overflow-y-auto p-2">
            <ul className="flex flex-col gap-1">
              {allItems.map((item) => (
                <li key={item.key}>
                  <NavLink item={item} active={isNavItemActive(item.href, pathname)} collapsed />
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar: 64px md+, 56px small */}
          <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-bg px-4 md:h-16 md:px-6">
            <h1 className="min-w-0 flex-1 truncate text-h3 font-bold">{title}</h1>
            <div className="relative hidden w-64 md:block lg:w-80">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
              />
              <Input
                type="search"
                aria-label={messages.adminNav.quickSearch}
                placeholder={messages.adminNav.quickSearchPlaceholder}
                className="pl-9"
              />
            </div>
            <ThemeToggle />
            <AvatarMenu user={user} />
          </header>

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 pb-24 md:px-6 md:pb-6 lg:px-8">
            {children}
          </main>

          {/* Small: bottom nav */}
          {!focusMode ? (
            <nav
              aria-label={messages.adminNav.menu}
              className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
            >
              <ul className="grid grid-cols-5">
                {bottomItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.href, pathname);
                  if (item.raised) {
                    return (
                      <li key={item.key} className="flex items-start justify-center">
                        <Link
                          href={item.href}
                          aria-label={item.label}
                          aria-current={active ? "page" : undefined}
                          className="-mt-5 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-contrast shadow-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          <Icon aria-hidden="true" className="size-6" />
                        </Link>
                      </li>
                    );
                  }
                  return (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-caption font-medium focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                          active ? "text-primary" : "text-text-muted",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-5" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Sheet open={contentSheetOpen} onOpenChange={setContentSheetOpen}>
                    <SheetTrigger asChild>
                      <button
                        type="button"
                        className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-caption font-medium text-text-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      >
                        <BookOpen aria-hidden="true" className="size-5" />
                        <span className="truncate">{messages.adminNav.content}</span>
                      </button>
                    </SheetTrigger>
                    <SheetContent side="bottom" showCloseButton={false}>
                      <SheetHeader>
                        <SheetTitle>{messages.adminNav.content}</SheetTitle>
                      </SheetHeader>
                      <SheetNavList
                        items={contentItems}
                        pathname={pathname}
                        onNavigate={() => setContentSheetOpen(false)}
                      />
                    </SheetContent>
                  </Sheet>
                </li>
                <li>
                  <Sheet open={moreSheetOpen} onOpenChange={setMoreSheetOpen}>
                    <SheetTrigger asChild>
                      <button
                        type="button"
                        className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-caption font-medium text-text-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      >
                        <MoreHorizontal aria-hidden="true" className="size-5" />
                        <span className="truncate">{messages.adminNav.more}</span>
                      </button>
                    </SheetTrigger>
                    <SheetContent side="bottom" showCloseButton={false}>
                      <SheetHeader>
                        <SheetTitle>{messages.adminNav.more}</SheetTitle>
                      </SheetHeader>
                      <SheetNavList
                        items={moreItems}
                        pathname={pathname}
                        onNavigate={() => setMoreSheetOpen(false)}
                      />
                      <div className="flex flex-col gap-1 border-t border-border pt-3">
                        <MoreThemeRow onDone={() => setMoreSheetOpen(false)} />
                        <div className="px-3">
                          <LogoutButton />
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>
                </li>
              </ul>
            </nav>
          ) : null}
        </div>
      </div>
    </TooltipProvider>
  );
}

function MoreThemeRow({ onDone }: { onDone: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => {
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
        onDone();
      }}
      className="inline-flex min-h-11 items-center gap-3 rounded-control px-3 text-small font-medium text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      {messages.adminNav.theme}
    </button>
  );
}
