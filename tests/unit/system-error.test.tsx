import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import PublicError from "@/app/error";
import { messages } from "@/lib/messages";

describe("PublicError", () => {
  it("renders a friendly error with retry, home and support links", () => {
    const reset = vi.fn();
    render(<PublicError error={new Error("boom")} reset={reset} />);

    expect(screen.getByRole("heading", { name: messages.system.errorTitle })).toBeDefined();
    expect(screen.getByRole("button", { name: messages.system.retry })).toBeDefined();
    expect(screen.getByRole("link", { name: messages.system.home }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: messages.system.support }).getAttribute("href")).toBe(
      "/contact",
    );
    expect(screen.queryByText("boom")).toBeNull();
  });
});
