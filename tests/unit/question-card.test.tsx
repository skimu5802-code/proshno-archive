import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuestionCard, type QuestionCardData } from "@/components/public/question-card";
import { messages } from "@/lib/messages";

const baseQuestion: QuestionCardData = {
  id: "1",
  slug: "eco-101-2024",
  variant: "",
  courseCode: "ECO 101",
  courseNameBn: "অর্থনীতি পরিচিতি",
  courseNameEn: "Introduction to Economics",
  examYear: 2024,
  sessionLabel: "2023-24",
  examKind: "regular",
  publishedAt: "2026-12-10T12:00:00.000Z",
  formats: ["pdf", "docx"],
  pdfSizeBytes: "2100000",
};

describe("QuestionCard", () => {
  it("renders course info, format chips and a link to the question page", () => {
    render(<QuestionCard question={baseQuestion} />);

    expect(screen.getByText("ECO 101")).toBeDefined();
    expect(screen.getByText("অর্থনীতি পরিচিতি")).toBeDefined();
    expect(screen.getByText("Introduction to Economics")).toBeDefined();
    expect(screen.getByText("2024")).toBeDefined();
    expect(screen.getByText("2023-24")).toBeDefined();
    expect(screen.getByText(messages.format.pdf)).toBeDefined();
    expect(screen.getByText(messages.format.docx)).toBeDefined();
    expect(screen.getByText("2.0 MB")).toBeDefined();

    const viewLinks = screen.getAllByRole("link", { name: /অর্থনীতি পরিচিতি|প্রশ্ন দেখুন/ });
    expect(viewLinks.length).toBeGreaterThan(0);
    for (const link of viewLinks) {
      expect(link.getAttribute("href")).toBe("/question/eco-101-2024");
    }
  });

  it("falls back to the course code when names are missing", () => {
    render(
      <QuestionCard
        question={{ ...baseQuestion, courseNameBn: null, courseNameEn: null, formats: ["pdf"] }}
      />,
    );
    expect(screen.getAllByText("ECO 101").length).toBeGreaterThan(0);
    expect(screen.queryByText(messages.format.docx)).toBeNull();
  });
});
