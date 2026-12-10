import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { messages } from "@/lib/messages";

export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-4">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-1 self-start rounded-control text-small font-medium text-primary transition-colors hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {messages.authLayout.backHome}
      </Link>
      <div className="w-full rounded-none border-0 bg-transparent p-0 sm:rounded-card sm:border sm:border-border sm:bg-surface sm:p-5 md:max-w-[27.5rem] lg:max-w-[26.25rem]">
        <h1 className="text-h1 font-bold text-text">{title}</h1>
        {intro ? <p className="mt-2 text-body text-text-muted">{intro}</p> : null}
        <div className="mt-5 flex flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}
