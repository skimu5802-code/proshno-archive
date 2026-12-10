import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/validators/contact";

describe("contact schema", () => {
  it("accepts a valid message with an optional question link", () => {
    const parsed = contactSchema.safeParse({
      name: "Test User",
      email: "user@test.local",
      message: "এই প্রশ্নে ভুল আছে।",
      questionLink: "/question/eco-101-2024",
    });
    expect(parsed.success).toBe(true);
  });

  it("accepts an empty question link", () => {
    const parsed = contactSchema.safeParse({
      name: "Test User",
      email: "user@test.local",
      message: "সাধারণ বার্তা",
      questionLink: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.questionLink).toBeUndefined();
    }
  });

  it("rejects missing fields, bad email and overlong message", () => {
    expect(
      contactSchema.safeParse({ name: "", email: "not-an-email", message: "" }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        name: "Test",
        email: "user@test.local",
        message: "x".repeat(5001),
      }).success,
    ).toBe(false);
  });

  it("rejects a question link that is neither a path nor a URL", () => {
    const parsed = contactSchema.safeParse({
      name: "Test",
      email: "user@test.local",
      message: "বার্তা",
      questionLink: "eco-101-2024",
    });
    expect(parsed.success).toBe(false);
  });
});
