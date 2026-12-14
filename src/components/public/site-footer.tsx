import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { messages } from "@/lib/messages";

const linkClass =
  "inline-flex min-h-11 items-center rounded-control text-body text-text-muted transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="container-page py-8 md:py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <div className="flex max-w-xs flex-col gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 w-fit self-start items-center rounded-control focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <Logo />
            </Link>
            <p className="text-small leading-relaxed text-text-muted">
              {messages.footer.description}
            </p>
          </div>

          <nav
            aria-label={messages.nav.mainNav}
            className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-10 lg:gap-x-12"
          >
            <div className="flex flex-col gap-3">
              <h2 className="text-body font-semibold text-text">
                {messages.footer.browseTitle}
              </h2>
              <ul className="flex flex-col gap-1">
                <li>
                  <Link href="/" className={linkClass}>
                    {messages.footer.departments}
                  </Link>
                </li>
                <li>
                  <Link href="/recent" className={linkClass}>
                    {messages.footer.recent}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="text-body font-semibold text-text">
                {messages.footer.helpTitle}
              </h2>
              <ul className="flex flex-col gap-1">
                <li>
                  <Link href="/about" className={linkClass}>
                    {messages.footer.about}
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className={linkClass}>
                    {messages.footer.contact}
                  </Link>
                </li>
                <li>
                  <Link href="/takedown" className={linkClass}>
                    {messages.footer.takedown}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 flex flex-col gap-3 sm:col-span-1">
              <h2 className="text-body font-semibold text-text">
                {messages.footer.legalTitle}
              </h2>
              <ul className="flex flex-row flex-wrap items-center gap-x-6 gap-y-1 sm:flex-col sm:flex-nowrap sm:items-start sm:gap-1">
                <li>
                  <Link href="/privacy" className={linkClass}>
                    {messages.footer.privacy}
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className={linkClass}>
                    {messages.footer.terms}
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-8 border-t border-border pt-5 md:mt-10 md:pt-6">
          <p className="text-small leading-relaxed text-text-muted">
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
