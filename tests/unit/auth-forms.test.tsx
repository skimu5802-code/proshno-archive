// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/login-form";
import { messages } from "@/lib/messages";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("auth form validation behavior", () => {
  it("shows field errors on blur, then revalidates on change", async () => {
    render(<LoginForm next={null} googleEnabled={false} />);

    const email = screen.getByLabelText(messages.form.email) as HTMLInputElement;
    fireEvent.focus(email);
    fireEvent.blur(email);

    await waitFor(() => {
      expect(screen.getByText(messages.validation.email)).toBeTruthy();
    });

    fireEvent.focus(email);
    fireEvent.change(email, { target: { value: "student@example.com" } });
    await waitFor(() => {
      expect(screen.queryByText(messages.validation.email)).toBeNull();
    });
  });

  it("server error renders an alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { error: { code: "UNAUTHORIZED", message: messages.errors.invalidCredentials } },
          { status: 401 },
        ),
      ),
    );
    render(<LoginForm next={null} googleEnabled={false} />);

    fireEvent.change(screen.getByLabelText(messages.form.email), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText(messages.form.password), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: messages.form.loginSubmit }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(messages.errors.invalidCredentials);
    vi.unstubAllGlobals();
  });
});
