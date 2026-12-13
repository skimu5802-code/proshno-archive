import type { ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, Smartphone, Users } from "lucide-react";
import { messages } from "@/lib/messages";

const BENEFITS = [
  { icon: CheckCircle2, label: messages.authLayout.benefitFree },
  { icon: Users, label: messages.authLayout.benefitDepartments },
  { icon: Smartphone, label: messages.authLayout.benefitMobile },
] as const;

function BrandPanel() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-contrast lg:flex lg:w-[45%]">
      <div className="flex flex-col gap-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-control text-h3 font-bold focus-visible:ring-2 focus-visible:ring-primary-contrast focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          lang="en"
        >
          <FileText aria-hidden="true" className="size-6" />
          {messages.site.name}
        </Link>
        <h2 className="text-display font-bold">{messages.authLayout.brandHeadline}</h2>
        <ul className="flex flex-col gap-3">
          {BENEFITS.map((benefit) => (
            <li key={benefit.label} className="flex items-center gap-3 text-body">
              <benefit.icon aria-hidden="true" className="size-5 shrink-0" />
              {benefit.label}
            </li>
          ))}
        </ul>
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 120"
        className="mt-10 w-full max-w-xs text-primary-contrast/30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="10" y="30" width="120" height="80" rx="6" />
        <rect x="40" y="15" width="120" height="80" rx="6" />
        <line x1="60" y1="40" x2="140" y2="40" />
        <line x1="60" y1="58" x2="140" y2="58" />
        <line x1="60" y1="76" x2="120" y2="76" />
      </svg>
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1">
      <BrandPanel />
      <div className="flex flex-1 flex-col bg-bg md:bg-surface">
        <div className="flex flex-1 flex-col items-center px-4 py-6 sm:px-6 md:justify-center">
          <Link
            href="/"
            className="mb-4 inline-flex min-h-11 items-center gap-2 self-start rounded-control text-h3 font-bold text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:self-center lg:hidden"
            lang="en"
          >
            <FileText aria-hidden="true" className="size-6 text-primary" />
            {messages.site.name}
          </Link>
          <div className="w-full max-w-md md:max-w-[27.5rem] lg:max-w-[26.25rem]">{children}</div>
        </div>
      </div>
    </div>
  );
}
