import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContactForm } from "@/components/public/contact-form";
import { messages } from "@/lib/messages";

describe("ContactForm", () => {
  it("renders all fields with labels", () => {
    render(<ContactForm />);

    expect(screen.getByLabelText(messages.contact.nameLabel)).toBeDefined();
    expect(screen.getByLabelText(messages.contact.emailLabel)).toBeDefined();
    expect(screen.getByLabelText(messages.contact.messageLabel)).toBeDefined();
    expect(screen.getByLabelText(messages.contact.questionLinkLabel)).toBeDefined();
    expect(screen.getByRole("button", { name: messages.contact.submit })).toBeDefined();
  });

  it("prefills the question link when provided", () => {
    render(<ContactForm defaultQuestionLink="/question/eco-101-2024" />);
    const input = screen.getByLabelText(messages.contact.questionLinkLabel) as HTMLInputElement;
    expect(input.value).toBe("/question/eco-101-2024");
  });
});
