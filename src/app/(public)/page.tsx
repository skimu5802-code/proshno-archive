import { CheckCircle2, Circle, CircleSlash, Clock3, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";

export default function HomePage() {
  return (
    <main className="container-page flex flex-1 flex-col gap-8 py-6">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-display font-bold">{messages.demo.h1}</h1>
          <span className="rounded-control bg-accent px-2 py-1 text-caption text-bg">
            {messages.demo.highlight}
          </span>
        </div>
        <p className="text-body text-text-muted">{messages.demo.intro}</p>
        <label className="text-small text-text-muted" htmlFor="demo-search">
          {messages.demo.searchLabel}
        </label>
        <input
          id="demo-search"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder={messages.demo.searchPlaceholder}
          className="min-h-12 w-full rounded-control border border-border bg-surface px-4 text-body text-text"
        />
        <p className="text-small text-text-muted">{messages.demo.themeHint}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 font-bold">{messages.demo.tokensTitle}</h2>
        <p className="text-body text-text-muted">{messages.demo.tokensBody}</p>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-control bg-primary px-3 py-2 text-small text-primary-contrast">
            {messages.demo.tokenPrimary}
          </span>
          <span className="rounded-control bg-surface px-3 py-2 text-small text-text">
            {messages.demo.tokenSurface}
          </span>
          <span className="rounded-card border border-border px-3 py-2 text-small text-text">
            {messages.demo.tokenCard}
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 font-bold">{messages.demo.typographyTitle}</h2>
        <p className="text-body text-text-muted">{messages.demo.typographyBody}</p>
        <p className="text-h1 font-bold" lang="en">
          {messages.demo.h1Sample}
        </p>
        <p className="text-h3 font-medium" lang="en">
          {messages.demo.h3Sample}
        </p>
        <p className="text-small text-text-muted" lang="en">
          {messages.demo.smallSample}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 font-bold">{messages.demo.buttonsTitle}</h2>
        <div className="flex flex-wrap gap-2">
          <Button>{messages.demo.primaryButton}</Button>
          <Button variant="secondary">{messages.demo.secondaryButton}</Button>
          <Button variant="ghost">{messages.demo.ghostButton}</Button>
          <Button disabled title={messages.demo.disabledReason}>
            {messages.demo.disabledButton}
          </Button>
        </div>
        <p className="text-small text-text-muted">{messages.demo.disabledReason}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 font-bold">{messages.demo.statusesTitle}</h2>
        <div className="flex flex-wrap gap-2">
          <span className="status-badge text-text-muted">
            <Circle aria-hidden="true" className="size-4" />
            {messages.demo.statusDraft}
          </span>
          <span className="status-badge text-text">
            <Clock3 aria-hidden="true" className="size-4 text-warning" />
            {messages.demo.statusInReview}
          </span>
          <span className="status-badge text-text">
            <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
            {messages.demo.statusPublished}
          </span>
          <span className="status-badge text-text">
            <XCircle aria-hidden="true" className="size-4 text-danger" />
            {messages.demo.statusRejected}
          </span>
          <span className="status-badge status-badge-muted text-text-muted">
            <CircleSlash aria-hidden="true" className="size-4" />
            {messages.demo.statusUnpublished}
          </span>
        </div>
      </section>
    </main>
  );
}
