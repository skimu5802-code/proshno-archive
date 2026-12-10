// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { getDevMailMessages } from "@/server/adapters/mail/dev-mail-adapter";
import { RateLimitError, ValidationError } from "@/server/errors/app-error";
import { sendContactMessage } from "@/server/services/contact-service";
import { clearRateLimits } from "@/server/services/rate-limit-service";

const validInput = {
  name: "Test User",
  email: "visitor@test.local",
  message: "এই প্রশ্নপত্রে একটি ভুল আছে।",
  questionLink: "/question/eco-101-2024",
};

describe("contact service", () => {
  beforeEach(() => {
    clearRateLimits();
  });

  it("sends the message through the dev mail adapter", async () => {
    await sendContactMessage(validInput, "203.0.113.10");

    const messages = getDevMailMessages().filter((message) => message.kind === "contact");
    expect(messages.length).toBeGreaterThan(0);
    const latest = messages[messages.length - 1];
    expect(latest?.fromEmail).toBe(validInput.email);
    expect(latest?.fromName).toBe(validInput.name);
    expect(latest?.message).toBe(validInput.message);
    expect(latest?.questionLink).toBe(validInput.questionLink);
  });

  it("rejects invalid input", async () => {
    await expect(
      sendContactMessage({ name: "", email: "bad", message: "" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rate-limits repeated submissions from the same email", async () => {
    for (let i = 0; i < 5; i++) {
      await sendContactMessage(validInput);
    }
    await expect(sendContactMessage(validInput)).rejects.toBeInstanceOf(RateLimitError);
  });
});
