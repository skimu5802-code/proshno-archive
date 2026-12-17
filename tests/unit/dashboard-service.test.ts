import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/repositories/dashboard-repository", () => ({
  countPublishedQuestions: vi.fn(),
  countQuestionsInReview: vi.fn(),
  countDownloadsSince: vi.fn(),
  countActiveStudentsSince: vi.fn(),
  countOwnDrafts: vi.fn(),
  countOwnReturned: vi.fn(),
  findQuestionCountsByMonth: vi.fn(),
  findDownloadCountsByDay: vi.fn(),
  findQuestionStatusCounts: vi.fn(),
  findOldestInReview: vi.fn(),
  findOwnDrafts: vi.fn(),
  findOwnReturned: vi.fn(),
  findRecentAuditLogs: vi.fn(),
}));

import * as dashboardRepository from "@/server/repositories/dashboard-repository";
import { getAdminDashboard, getManagerDashboard } from "@/server/services/dashboard-service";
import { messages } from "@/lib/messages";

describe("dashboard chart data", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dashboardRepository.countPublishedQuestions).mockResolvedValue(0);
    vi.mocked(dashboardRepository.countQuestionsInReview).mockResolvedValue(0);
    vi.mocked(dashboardRepository.countDownloadsSince).mockResolvedValue(0);
    vi.mocked(dashboardRepository.countActiveStudentsSince).mockResolvedValue([{ userId: 1n }]);
    vi.mocked(dashboardRepository.countOwnDrafts).mockResolvedValue(0);
    vi.mocked(dashboardRepository.countOwnReturned).mockResolvedValue(0);
    vi.mocked(dashboardRepository.findQuestionCountsByMonth).mockResolvedValue([]);
    vi.mocked(dashboardRepository.findDownloadCountsByDay).mockResolvedValue([]);
    vi.mocked(dashboardRepository.findQuestionStatusCounts).mockResolvedValue([]);
    vi.mocked(dashboardRepository.findOldestInReview).mockResolvedValue([]);
    vi.mocked(dashboardRepository.findOwnDrafts).mockResolvedValue([]);
    vi.mocked(dashboardRepository.findOwnReturned).mockResolvedValue([]);
    vi.mocked(dashboardRepository.findRecentAuditLogs).mockResolvedValue([]);
  });

  it("fills missing Dhaka calendar periods with zeroes", async () => {
    const now = new Date("2026-12-31T20:00:00.000Z");
    vi.mocked(dashboardRepository.findQuestionCountsByMonth).mockResolvedValue([
      { period: "2026-12", count: 2n },
      { period: "2027-01", count: 5n },
    ]);
    vi.mocked(dashboardRepository.findDownloadCountsByDay).mockResolvedValue([
      { period: "2026-12-31", count: 4n },
      { period: "2027-01-01", count: 3n },
    ]);
    vi.mocked(dashboardRepository.findQuestionStatusCounts).mockResolvedValue([
      { status: "published", _count: { _all: 6 } },
      { status: "draft", _count: { _all: 2 } },
    ]);

    const result = await getAdminDashboard(now);

    expect(result.questionTrend.map(({ key, value }) => [key, value])).toEqual([
      ["2026-08", 0],
      ["2026-09", 0],
      ["2026-10", 0],
      ["2026-11", 0],
      ["2026-12", 2],
      ["2027-01", 5],
    ]);
    expect(result.downloadTrend.map(({ key, value }) => [key, value])).toEqual([
      ["2026-12-26", 0],
      ["2026-12-27", 0],
      ["2026-12-28", 0],
      ["2026-12-29", 0],
      ["2026-12-30", 0],
      ["2026-12-31", 4],
      ["2027-01-01", 3],
    ]);
    expect(result.questionStatuses.map(({ status, value }) => [status, value])).toEqual([
      ["draft", 2],
      ["in_review", 0],
      ["published", 6],
      ["rejected", 0],
      ["unpublished", 0],
    ]);
    expect(dashboardRepository.countDownloadsSince).toHaveBeenCalledWith(
      new Date("2026-12-31T18:00:00.000Z"),
    );
  });

  it("scopes manager activity and chart data while keeping counts independent of list limits", async () => {
    const managerId = 18n;
    const now = new Date("2026-12-15T12:00:00.000Z");
    vi.mocked(dashboardRepository.countOwnDrafts).mockResolvedValue(7);
    vi.mocked(dashboardRepository.countOwnReturned).mockResolvedValue(6);
    vi.mocked(dashboardRepository.findRecentAuditLogs).mockResolvedValue([
      {
        id: 21n,
        action: "question.draft.update",
        entityType: "question",
        createdAt: now,
        users: { name: "Editor" },
      },
    ]);

    const result = await getManagerDashboard(managerId, now);

    expect(result.draftCount).toBe(7);
    expect(result.returnedCount).toBe(6);
    expect(dashboardRepository.findRecentAuditLogs).toHaveBeenCalledWith(8, managerId);
    expect(dashboardRepository.findQuestionCountsByMonth).toHaveBeenCalledWith(now, managerId);
    expect(dashboardRepository.findQuestionStatusCounts).toHaveBeenCalledWith(managerId);
    expect(result.activity).toEqual([
      {
        id: "21",
        actorName: "Editor",
        label: messages.adminDashboard.activityActions.questionDraftUpdate,
        timeLabel: messages.adminDashboard.justNow,
      },
    ]);
    expect(dashboardRepository.findDownloadCountsByDay).not.toHaveBeenCalled();
  });
});
