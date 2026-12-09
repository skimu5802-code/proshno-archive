"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { messages } from "@/lib/messages";
import { getJson } from "@/lib/api-client";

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
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ user: SessionUser }>("/api/v1/auth/me")
      .then((result) => {
        if (active && result.ok && result.data) {
          setUser(result.data.user);
        }
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return loaded ? user : null;
}

export function SiteHeader() {
  const user = useSessionUser();

  return (
    <header className="border-b border-border bg-bg">
      <div className="container-page flex min-h-14 items-center justify-between gap-3 py-2">
        <Link href="/" className="text-h3 font-bold" lang="en">
          {messages.site.name}
        </Link>
        <div className="flex items-center gap-3">
          {user ? (
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center text-small font-medium text-primary"
            >
              {user.name}
            </Link>
          ) : (
            <nav aria-label={messages.nav.authNav} className="flex items-center gap-2 text-small">
              <Link href="/login" className="inline-flex min-h-11 items-center font-medium text-primary">
                {messages.nav.login}
              </Link>
              <span aria-hidden="true" className="text-text-muted">
                /
              </span>
              <Link href="/signup" className="inline-flex min-h-11 items-center font-medium text-primary">
                {messages.nav.signup}
              </Link>
            </nav>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="border-b border-border bg-bg">
      <div className="container-page flex min-h-14 items-center justify-between gap-3 py-2">
        <Link href="/" className="text-h3 font-bold" lang="en">
          {messages.site.name}
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
