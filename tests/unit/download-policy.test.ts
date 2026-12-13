import { describe, expect, it } from "vitest";
import {
  canDownload,
  type DownloadFileContext,
  type DownloadLimits,
  type DownloadUser,
} from "@/server/policies/download-policy";

const resetAt = new Date("2026-12-14T00:00:00.000Z");

const baseUser: DownloadUser = {
  role: "student",
  isActive: true,
  deletedAt: null,
  emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const baseFile: DownloadFileContext = {
  questionStatus: "published",
  questionDeletedAt: null,
  fileDeletedAt: null,
  format: "pdf",
};

const baseLimits: DownloadLimits = {
  todayCount: 0,
  dailyLimit: 50,
  resetAt,
  price: 0,
};

describe("canDownload policy", () => {
  it("guest (no user) is refused", () => {
    expect(canDownload(null, baseFile, baseLimits)).toEqual({
      allowed: false,
      reason: "guest",
    });
  });

  it("unverified email is refused", () => {
    const user: DownloadUser = { ...baseUser, emailVerifiedAt: null };
    expect(canDownload(user, baseFile, baseLimits)).toEqual({
      allowed: false,
      reason: "unverified",
    });
  });

  it("inactive or soft-deleted account is refused", () => {
    expect(canDownload({ ...baseUser, isActive: false }, baseFile, baseLimits)).toEqual({
      allowed: false,
      reason: "inactive",
    });
    expect(canDownload({ ...baseUser, deletedAt: new Date() }, baseFile, baseLimits)).toEqual({
      allowed: false,
      reason: "inactive",
    });
  });

  it("manager and super admin cannot download via this gate", () => {
    expect(canDownload({ ...baseUser, role: "content_manager" }, baseFile, baseLimits)).toEqual({
      allowed: false,
      reason: "forbidden-role",
    });
    expect(canDownload({ ...baseUser, role: "super_admin" }, baseFile, baseLimits)).toEqual({
      allowed: false,
      reason: "forbidden-role",
    });
  });

  it("unpublished / deleted question or file is refused", () => {
    for (const status of ["draft", "in_review", "unpublished", "rejected"] as const) {
      expect(canDownload(baseUser, { ...baseFile, questionStatus: status }, baseLimits)).toEqual({
        allowed: false,
        reason: "not-published",
      });
    }
    expect(
      canDownload(baseUser, { ...baseFile, questionDeletedAt: new Date() }, baseLimits),
    ).toEqual({ allowed: false, reason: "not-published" });
    expect(canDownload(baseUser, { ...baseFile, fileDeletedAt: new Date() }, baseLimits)).toEqual({
      allowed: false,
      reason: "not-published",
    });
  });

  it("daily limit exceeded is refused with reset time", () => {
    const decision = canDownload(baseUser, baseFile, {
      ...baseLimits,
      todayCount: 50,
      dailyLimit: 50,
    });
    expect(decision).toEqual({ allowed: false, reason: "daily-limit", resetAt });
  });

  it("unlimited (null/0) never blocks on count", () => {
    expect(
      canDownload(baseUser, baseFile, { ...baseLimits, todayCount: 999, dailyLimit: null }),
    ).toEqual({
      allowed: true,
      requiresPayment: false,
    });
    expect(
      canDownload(baseUser, baseFile, { ...baseLimits, todayCount: 999, dailyLimit: 0 }),
    ).toEqual({
      allowed: true,
      requiresPayment: false,
    });
  });

  it("paid price requires payment (future); free allows", () => {
    expect(canDownload(baseUser, baseFile, { ...baseLimits, price: 10 })).toEqual({
      allowed: false,
      reason: "payment-required",
    });
    expect(canDownload(baseUser, baseFile, baseLimits)).toEqual({
      allowed: true,
      requiresPayment: false,
    });
  });

  it("ready: active verified student + published file under limit", () => {
    expect(canDownload(baseUser, baseFile, baseLimits)).toEqual({
      allowed: true,
      requiresPayment: false,
    });
  });
});
