import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { messages } from "@/lib/messages";

const mockUseOffline = vi.fn(() => false);

vi.mock("next/offline", () => ({
  useOffline: () => mockUseOffline(),
}));

describe("OfflineBanner", () => {
  it("renders nothing while online", () => {
    mockUseOffline.mockReturnValue(false);
    const { container } = render(<OfflineBanner />);
    expect(container.firstChild).toBeNull();
  });

  it("shows the offline message when offline", () => {
    mockUseOffline.mockReturnValue(true);
    render(<OfflineBanner />);
    expect(screen.getByText(messages.system.offlineTitle)).toBeDefined();
    expect(screen.getByText(messages.system.offlineBody)).toBeDefined();
  });
});
