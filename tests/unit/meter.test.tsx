import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Meter } from "@/components/shared/meter";
import { messages } from "@/lib/messages";

describe("Meter", () => {
  it("shows today count against the daily limit", () => {
    render(<Meter todayCount={12} dailyLimit={50} />);
    expect(screen.getByText(/১২\/৫০/)).toBeDefined();
    expect(screen.getByRole("meter")).toBeDefined();
  });

  it("shows unlimited when there is no limit", () => {
    render(<Meter todayCount={3} dailyLimit={null} />);
    expect(screen.getByText(new RegExp(messages.accountTabs.unlimited))).toBeDefined();
    expect(screen.queryByRole("meter")).toBeNull();
  });
});
