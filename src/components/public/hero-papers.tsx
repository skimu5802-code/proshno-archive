export function HeroPapers() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 320 240"
      className="h-auto w-full max-w-sm text-primary"
      fill="none"
    >
      <rect
        x="70"
        y="30"
        width="180"
        height="180"
        rx="12"
        transform="rotate(-8 160 120)"
        fill="var(--primary-soft)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect
        x="85"
        y="45"
        width="180"
        height="180"
        rx="12"
        transform="rotate(4 175 135)"
        fill="var(--bg)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect
        x="100"
        y="60"
        width="180"
        height="180"
        rx="12"
        fill="var(--bg)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect x="122" y="88" width="110" height="10" rx="5" fill="currentColor" opacity="0.55" />
      <rect x="122" y="110" width="136" height="8" rx="4" fill="currentColor" opacity="0.3" />
      <rect x="122" y="128" width="120" height="8" rx="4" fill="currentColor" opacity="0.3" />
      <rect x="122" y="146" width="128" height="8" rx="4" fill="currentColor" opacity="0.3" />
      <rect
        x="122"
        y="170"
        width="64"
        height="22"
        rx="11"
        fill="var(--accent-soft)"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <circle
        cx="252"
        cy="82"
        r="16"
        fill="var(--success-soft)"
        stroke="var(--success)"
        strokeWidth="2"
      />
      <path
        d="M244 82l6 6 10-12"
        stroke="var(--success)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
