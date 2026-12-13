import Link from "next/link";
import { FileText } from "lucide-react";
import { messages } from "@/lib/messages";

const linkClass =
  "inline-flex min-h-11 items-center rounded-control text-small text-text-muted transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="container-page flex flex-col gap-8 py-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex max-w-md flex-col gap-2">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 self-start rounded-control text-h3 font-bold text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <FileText aria-hidden="true" className="size-6 text-primary" />
              {messages.site.nameBn}
            </Link>
            <p className="text-small text-text-muted">{messages.footer.description}</p>
          </div>

          <nav
            aria-label={messages.footer.browseTitle}
            className="grid grid-cols-2 gap-x-10 gap-y-6 lg:grid-cols-3"
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-small font-semibold text-text">{messages.footer.browseTitle}</h2>
              <Link href="/" className={linkClass}>
                {messages.footer.departments}
              </Link>
              <Link href="/recent" className={linkClass}>
                {messages.footer.recent}
              </Link>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-small font-semibold text-text">{messages.footer.helpTitle}</h2>
              <Link href="/about" className={linkClass}>
                {messages.footer.about}
              </Link>
              <Link href="/contact" className={linkClass}>
                {messages.footer.contact}
              </Link>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-small font-semibold text-text">{messages.footer.legalTitle}</h2>
              <Link href="/privacy" className={linkClass}>
                {messages.footer.privacy}
              </Link>
              <Link href="/terms" className={linkClass}>
                {messages.footer.terms}
              </Link>
            </div>
          </nav>
        </div>

        <p className="border-t border-border pt-4 text-caption text-text-muted">
          {messages.footer.copyright}
        </p>
      </div>
    </footer>
  );
}
