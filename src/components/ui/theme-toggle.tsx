"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { messages } from "@/lib/messages";

type Theme = "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem("theme", theme);
}

export function ThemeToggle() {
  React.useEffect(() => {
    const stored = window.localStorage.getItem("theme");
    const initial: Theme =
      stored === "dark" || stored === "light"
        ? stored
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.dataset.theme = initial;
  }, []);

  return (
    <div className="inline-flex">
      <button
        type="button"
        onClick={() => applyTheme("dark")}
        aria-label={messages.theme.toDark}
        className="inline-flex size-11 items-center justify-center rounded-control border border-border bg-surface text-text dark:hidden"
      >
        <Moon aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        onClick={() => applyTheme("light")}
        aria-label={messages.theme.toLight}
        className="hidden size-11 items-center justify-center rounded-control border border-border bg-surface text-text dark:inline-flex"
      >
        <Sun aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
