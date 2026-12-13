"use client";

import { useEffect, useState, type ReactNode } from "react";

export function StickyDownloadBar({ children }: { children: ReactNode }) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const visualViewport = window.visualViewport;
    if (!visualViewport) {
      return;
    }
    const onResize = () => {
      const heightDiff = window.innerHeight - visualViewport.height;
      setKeyboardOpen(heightDiff > 150);
    };
    onResize();
    visualViewport.addEventListener("resize", onResize);
    return () => visualViewport.removeEventListener("resize", onResize);
  }, []);

  if (keyboardOpen) {
    return null;
  }

  return (
    <div
      data-download-bar
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur"
    >
      {children}
    </div>
  );
}
