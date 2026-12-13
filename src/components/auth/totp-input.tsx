"use client";

import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const DIGITS = 6;

/**
 * Six-box TOTP entry: auto-advance on digit, backspace returns, paste fills
 * all boxes (recovery codes paste as 12 hex chars — caller handles those
 * through the same value when it is not 6 digits).
 */
export function TotpInput({
  id,
  value,
  onChange,
  disabled,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const digits = Array.from({ length: DIGITS }, (_, i) => value[i] ?? "");

  function focusIndex(index: number) {
    const clamped = Math.max(0, Math.min(DIGITS - 1, index));
    setFocusedIndex(clamped);
    inputsRef.current[clamped]?.focus();
    inputsRef.current[clamped]?.select();
  }

  function handleChange(index: number, raw: string) {
    const cleaned = raw.replace(/[^\dA-Za-z]/g, "");
    if (!cleaned) {
      const next = value.split("");
      next[index] = "";
      onChange(next.join(""));
      return;
    }
    if (cleaned.length > 1 && index === 0) {
      onChange(cleaned.slice(0, DIGITS));
      focusIndex(Math.min(DIGITS - 1, cleaned.length - 1));
      return;
    }
    const next = value.split("");
    next[index] = cleaned[cleaned.length - 1] ?? "";
    onChange(next.join(""));
    if (index < DIGITS - 1) {
      focusIndex(index + 1);
    }
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
    }
    if (event.key === "ArrowRight" && index < DIGITS - 1) {
      event.preventDefault();
      focusIndex(index + 1);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text").trim();
    if (!text) return;
    event.preventDefault();
    const compact = text.replace(/[\s-]/g, "");
    if (/^\d{6}$/.test(compact)) {
      onChange(compact);
      focusIndex(DIGITS - 1);
    } else {
      onChange(compact);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-2" role="group" aria-label={messages.auth.twoFactorCode}>
        {digits.map((digit, index) => (
          <Input
            key={index}
            ref={(element) => {
              inputsRef.current[index] = element;
            }}
            id={`${id}-${index}`}
            aria-label={`${messages.auth.twoFactorCode} ${index + 1}`}
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={index === 0 ? DIGITS : 1}
            value={digit}
            disabled={disabled}
            aria-invalid={invalid}
            onFocus={() => setFocusedIndex(index)}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
            className={cn(
              "h-12 w-full min-w-0 text-center font-latin text-body tabular-nums",
              invalid && "border-danger",
              focusedIndex === index && "border-primary",
            )}
          />
        ))}
      </div>
    </div>
  );
}
