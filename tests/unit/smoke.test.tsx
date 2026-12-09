import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";
import HomePage from "@/app/(public)/page";
import { cn } from "@/lib/utils";

describe("foundation smoke", () => {
  it("merges Tailwind class names via cn", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("renders the shadcn Button primitive", () => {
    render(<Button>ডাউনলোড</Button>);
    expect(screen.getByRole("button", { name: "ডাউনলোড" })).toBeDefined();
  });

  it("renders the home page heading", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1, name: "proshnoarchive.com" })).toBeDefined();
  });
});
