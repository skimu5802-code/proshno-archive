import { cn } from "@/lib/utils";

/**
 * Brand mark. Colors are fixed brand colors on purpose (an asset, not UI):
 * do not replace them with theme tokens. Keep in sync with src/app/icon.svg.
 * `detailed` adds the tilted back page; use it only at 48px and above.
 */
export function LogoMark({
  className,
  detailed = false,
}: {
  className?: string;
  detailed?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-8 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="#2554C7" />
      {detailed && (
        <rect
          x="21"
          y="9"
          width="30"
          height="42"
          rx="3"
          fill="#fff"
          fillOpacity=".38"
          transform="rotate(9 36 30)"
        />
      )}
      <path
        d="M20 11H37L47 21V50A3 3 0 0 1 44 53H20A3 3 0 0 1 17 50V14A3 3 0 0 1 20 11Z"
        fill="#fff"
      />
      <path d="M37 11V18A3 3 0 0 0 40 21H47Z" fill="#C9D6F7" />
      <rect x="22" y="28" width="20" height="3.5" rx="1.75" fill="#2554C7" />
      <rect x="22" y="35.5" width="14" height="3.5" rx="1.75" fill="#2554C7" />
      <circle cx="46" cy="47" r="13.5" fill="#2554C7" />
      <circle cx="46" cy="47" r="10.5" fill="#F5A524" />
      <path
        d="M46 42.5V50.5M42.4 46.9L46 50.5L49.6 46.9"
        fill="none"
        stroke="#0F172A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mark + wordmark. The text uses the site font, so it follows light/dark automatically. */
export function Logo({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-2.5 font-bold text-primary", className)}
    >
      <LogoMark />
      {showText ? (
        <span className="text-[1.1875rem] leading-none">প্রশ্ন আর্কাইভ</span>
      ) : (
        <span className="sr-only">প্রশ্ন আর্কাইভ</span>
      )}
    </span>
  );
}
