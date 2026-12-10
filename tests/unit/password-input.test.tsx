import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PasswordInput } from "@/components/auth/password-input";
import { messages } from "@/lib/messages";

describe("PasswordInput", () => {
  it("toggles password visibility", () => {
    render(<PasswordInput id="password" aria-label="পাসওয়ার্ড" />);

    const input = screen.getByLabelText("পাসওয়ার্ড") as HTMLInputElement;
    expect(input.type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: messages.authLayout.showPassword }));
    expect(input.type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: messages.authLayout.hidePassword }));
    expect(input.type).toBe("password");
  });

  it("shows a caps-lock warning when Caps Lock is on", () => {
    render(<PasswordInput id="password" aria-label="পাসওয়ার্ড" capsLockHintId="caps-hint" />);

    const input = screen.getByLabelText("পাসওয়ার্ড");
    fireEvent.keyDown(input, { getModifierState: (key: string) => key === "CapsLock" });

    expect(screen.getByText(messages.authLayout.capsLockOn)).toBeDefined();
  });
});
