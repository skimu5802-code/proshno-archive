import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuthCard } from "@/components/auth/auth-card";
import { messages } from "@/lib/messages";

describe("AuthCard", () => {
  it("renders the title, intro and back-home link", () => {
    render(
      <AuthCard title={messages.nav.login} intro={messages.form.loginIntro}>
        <p>form content</p>
      </AuthCard>,
    );

    expect(screen.getByRole("heading", { level: 1, name: messages.nav.login })).toBeDefined();
    expect(screen.getByText(messages.form.loginIntro)).toBeDefined();
    expect(screen.getByText("form content")).toBeDefined();

    const backHome = screen.getByRole("link", { name: new RegExp(messages.authLayout.backHome) });
    expect(backHome.getAttribute("href")).toBe("/");
  });
});
