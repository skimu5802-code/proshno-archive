"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

export interface PasswordInputProps extends Omit<React.ComponentProps<typeof Input>, "type"> {
  capsLockHintId?: string;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ className, capsLockHintId, onKeyDown, onKeyUp, onBlur, ...props }, ref) {
    const [visible, setVisible] = React.useState(false);
    const [capsLockOn, setCapsLockOn] = React.useState(false);

    const updateCapsLock = (event: React.KeyboardEvent<HTMLInputElement>): void => {
      if (typeof event.getModifierState === "function") {
        setCapsLockOn(event.getModifierState("CapsLock"));
      }
    };

    return (
      <div className="flex flex-col gap-1">
        <div className="relative">
          <Input
            ref={ref}
            type={visible ? "text" : "password"}
            className={cn("pr-12", className)}
            onKeyDown={(event) => {
              updateCapsLock(event);
              onKeyDown?.(event);
            }}
            onKeyUp={(event) => {
              updateCapsLock(event);
              onKeyUp?.(event);
            }}
            onBlur={(event) => {
              setCapsLockOn(false);
              onBlur?.(event);
            }}
            {...props}
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label={visible ? messages.authLayout.hidePassword : messages.authLayout.showPassword}
            aria-pressed={visible}
            onClick={() => setVisible((current) => !current)}
            className="absolute top-1/2 right-1 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-control text-text-muted transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {visible ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
        {capsLockOn ? (
          <p
            id={capsLockHintId}
            role="status"
            className="text-small text-warning"
          >
            {messages.authLayout.capsLockOn}
          </p>
        ) : null}
      </div>
    );
  },
);
