import { ThemeToggle } from "@/components/ui/theme-toggle";
import { messages } from "@/lib/messages";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-bg">
      <div className="container-page flex min-h-14 items-center justify-between gap-3 py-2">
        <span className="text-h3 font-bold" lang="en">
          {messages.site.name}
        </span>
        <ThemeToggle />
      </div>
    </header>
  );
}
