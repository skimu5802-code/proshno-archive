import type { Metadata } from "next";
import type { ReactNode } from "react";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { getEnv } from "@/server/env";

export interface StaticPageSection {
  heading: string;
  body: string;
}

export function buildStaticMetadata(input: {
  path: string;
  title: string;
  description: string;
}): Metadata {
  const url = `${getEnv().APP_URL}${input.path}`;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      type: "website",
    },
  };
}

export function StaticPage({
  title,
  intro,
  updatedAt,
  children,
}: {
  title: string;
  intro?: string;
  updatedAt: Date;
  children?: ReactNode;
}) {
  return (
    <main className="container-page flex flex-1 flex-col py-6">
      <article className="mx-auto flex w-full max-w-[45rem] flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-h1 font-bold text-text">{title}</h1>
          {intro ? <p className="text-body text-text-muted">{intro}</p> : null}
          <p className="text-small text-text-muted">
            {messages.staticPages.lastUpdated}{" "}
            <time dateTime={updatedAt.toISOString()}>{formatDateBn(updatedAt)}</time>
          </p>
        </header>
        {children}
      </article>
    </main>
  );
}

export function StaticSections({ sections }: { sections: readonly StaticPageSection[] }) {
  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="text-h2 font-bold text-text">{section.heading}</h2>
          <p className="text-[1.125rem] leading-[1.7] text-text">{section.body}</p>
        </section>
      ))}
    </div>
  );
}
