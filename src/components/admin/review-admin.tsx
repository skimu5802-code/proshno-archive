"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, Clock3, Download, ExternalLink, HelpCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/shared/status-badge";
import { getJson, postJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const bn = new Intl.NumberFormat("bn-BD");
const PAGE_SIZE = 20;

interface QueueRow {
  id: string;
  status: string;
  createdAt: string;
  waitingMs: number;
  isStale: boolean;
  waitingLabel: string;
  course: { id: string; code: string; nameBn: string | null; nameEn: string | null };
  exam: { examYear: number; sessionLabel: string | null; kind: string };
  uploader: {
    id: string;
    name: string;
    department: { id: string; nameBn: string; slug: string } | null;
  };
}

interface QueueResult {
  rows: QueueRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface ReviewFile {
  id: string;
  format: string;
  originalName: string;
  mimeType: string;
  sizeBytes: string;
  sha256: string;
  uploadedBy: string;
  createdAt: string;
}

interface ReviewQuestion {
  id: string;
  courseId: string;
  examId: string;
  variant: string;
  slug: string;
  status: string;
  uploadedBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  publishedAt: string | null;
  downloadCount: number;
  createdAt: string;
  updatedAt: string;
  courses: { id: string; code: string; nameBn: string | null; nameEn: string | null };
  exams: { id: string; examYear: number; sessionLabel: string | null; kind: string };
  questionFiles: ReviewFile[];
}

interface ReviewDetail {
  question: ReviewQuestion;
  prevId: string | null;
  nextId: string | null;
}

function kindLabel(kind: string): string {
  if (kind === "improvement") return messages.adminUpload.kindImprovement;
  if (kind === "special") return messages.adminUpload.kindSpecial;
  return messages.adminUpload.kindRegular;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bn.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${bn.format(Math.round(bytes / 1024))} KB`;
  return `${bn.format(Math.round((bytes / (1024 * 1024)) * 10) / 10)} MB`;
}

export function ReviewQueueAdmin() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [rows, setRows] = useState<QueueRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const rowRefs = useRef<(HTMLTableRowElement | HTMLLIElement | null)[]>([]);

  const buildHref = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(nextPage));
      return `${pathname}?${params.toString()}`;
    },
    [pathname, searchParams],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getJson<QueueResult>(
      `/api/v1/admin/review?page=${page}&pageSize=${PAGE_SIZE}`,
    );
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setRows(result.data.rows);
    setTotal(result.data.total);
    setFocusedIndex(0);
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "j" || event.key === "J") {
        setFocusedIndex((prev) => {
          const next = Math.min(prev + 1, rows.length - 1);
          rowRefs.current[next]?.focus();
          return next;
        });
      } else if (event.key === "k" || event.key === "K") {
        setFocusedIndex((prev) => {
          const next = Math.max(prev - 1, 0);
          rowRefs.current[next]?.focus();
          return next;
        });
      } else if (event.key === "Enter" && rows[focusedIndex]) {
        router.push(`/admin/review/${rows[focusedIndex].id}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rows, focusedIndex, router]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-h3 font-semibold text-text">{messages.adminReview.queueTitle}</h3>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={messages.adminReview.shortcutsHelp}
            >
              <HelpCircle aria-hidden="true" />
              <span className="hidden lg:inline">?</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <p className="text-small font-semibold text-text">
              {messages.adminReview.shortcutsHelp}
            </p>
            <ul className="mt-2 flex flex-col gap-1 text-small text-text-muted">
              <li>{messages.adminReview.shortcutNext}</li>
              <li>{messages.adminReview.shortcutPrev}</li>
              <li>{messages.adminReview.shortcutApprove}</li>
              <li>{messages.adminReview.shortcutReject}</li>
              <li>{messages.adminReview.shortcutHelp}</li>
            </ul>
          </PopoverContent>
        </Popover>
      </div>

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <ReviewQueueSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Clock3 aria-hidden="true" />}
          title={messages.adminReview.queueEmptyTitle}
          description={messages.adminReview.queueEmptyHint}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminReview.course}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminReview.exam}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminReview.uploader}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminReview.submitted}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{messages.adminReview.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr
                    key={row.id}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                    tabIndex={index === focusedIndex ? 0 : -1}
                    onFocus={() => setFocusedIndex(index)}
                    className={cn(
                      "cursor-pointer border-b border-border last:border-b-0 hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary",
                      index === focusedIndex && "bg-primary-soft/40",
                    )}
                    onClick={() => router.push(`/admin/review/${row.id}`)}
                  >
                    <td className="px-4 py-3">
                      <span lang="en" className="font-latin font-medium tabular-nums text-text">
                        {row.course.code}
                      </span>
                      <span className="block text-caption text-text-muted">
                        {row.course.nameBn ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span lang="en" className="font-latin tabular-nums">
                        {row.exam.examYear}
                      </span>
                      {row.exam.sessionLabel ? (
                        <span lang="en" className="font-latin tabular-nums text-text-muted">
                          {" "}
                          ({row.exam.sessionLabel})
                        </span>
                      ) : null}
                      <span className="block text-caption text-text-muted">
                        {kindLabel(row.exam.kind)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-text">{row.uploader.name}</span>
                      {row.uploader.department ? (
                        <span className="block text-caption text-text-muted">
                          {row.uploader.department.nameBn}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-text-muted">{row.waitingLabel}</span>
                      {row.isStale ? (
                        <Badge variant="warning" className="ml-2">
                          <AlertTriangle aria-hidden="true" className="size-3" />
                          {messages.adminReview.stale}
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Button type="button" variant="secondary" size="sm" asChild>
                        <Link href={`/admin/review/${row.id}`}>{messages.adminReview.open}</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((row, index) => (
              <li
                key={row.id}
                ref={(el) => {
                  rowRefs.current[index] = el;
                }}
                tabIndex={index === focusedIndex ? 0 : -1}
                onFocus={() => setFocusedIndex(index)}
                className="focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Link href={`/admin/review/${row.id}`} className="block">
                  <Card className="py-0">
                    <CardContent className="flex flex-col gap-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span lang="en" className="font-latin font-medium tabular-nums text-text">
                          {row.course.code}
                        </span>
                        {row.isStale ? (
                          <Badge variant="warning">
                            <AlertTriangle aria-hidden="true" className="size-3" />
                            {messages.adminReview.stale}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="truncate text-small text-text">{row.course.nameBn ?? "—"}</p>
                      <p className="text-caption text-text-muted">
                        <span lang="en" className="font-latin tabular-nums">
                          {row.exam.examYear}
                        </span>{" "}
                        · {kindLabel(row.exam.kind)} · {row.uploader.name}
                        {row.uploader.department ? ` · ${row.uploader.department.nameBn}` : ""}
                      </p>
                      <p className="text-caption text-text-muted">{row.waitingLabel}</p>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}
    </div>
  );
}

export function ReviewScreenAdmin({ id }: { id: string }) {
  const router = useRouter();
  const [detail, setDetail] = useState<ReviewDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checklist, setChecklist] = useState({
    courseMatches: false,
    readable: false,
    complete: false,
    notDuplicate: false,
  });
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"file" | "info">("file");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getJson<ReviewDetail>(`/api/v1/admin/review?id=${id}`);
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setDetail(result.data);
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const question = detail?.question;
  const pdfFile = question?.questionFiles.find((f) => f.format === "pdf");
  const otherFiles = question?.questionFiles.filter((f) => f.format !== "pdf") ?? [];

  const goNext = useCallback(() => {
    if (detail?.nextId) {
      router.push(`/admin/review/${detail.nextId}`);
    } else {
      router.push("/admin/review");
    }
  }, [detail, router]);

  const onApprove = async (): Promise<void> => {
    if (!question) return;
    setBusy(true);
    const result = await postJson(`/api/v1/admin/review?id=${question.id}&action=approve`, {
      checklist,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminReview.approved, {
      duration: 5000,
      action: {
        label: messages.adminReview.undoApprove,
        onClick: () => {
          void postJson(`/api/v1/admin/review?id=${question.id}&action=unpublish`, {}).then(
            (undoResult) => {
              if (undoResult.ok) {
                toast.success(messages.adminReview.unpublished);
                void load();
              }
            },
          );
        },
      },
    });
    goNext();
  };

  const onReject = async (): Promise<void> => {
    if (!question) return;
    if (rejectReason.trim().length < 10) {
      setRejectError(messages.adminReview.reasonRequired);
      return;
    }
    setBusy(true);
    setRejectError(null);
    const result = await postJson(`/api/v1/admin/review?id=${question.id}&action=reject`, {
      reason: rejectReason.trim(),
    });
    setBusy(false);
    if (!result.ok) {
      setRejectError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(messages.adminReview.rejected);
    setRejectOpen(false);
    setRejectReason("");
    goNext();
  };

  const onUnpublish = async (): Promise<void> => {
    if (!question) return;
    setBusy(true);
    const result = await postJson(`/api/v1/admin/review?id=${question.id}&action=unpublish`, {});
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminReview.unpublished);
    await load();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "a" || event.key === "A") {
        if (question?.status === "in_review") void onApprove();
      } else if (event.key === "r" || event.key === "R") {
        if (question?.status === "in_review") setRejectOpen(true);
      } else if (event.key === "j" || event.key === "J") {
        if (detail?.nextId) router.push(`/admin/review/${detail.nextId}`);
      } else if (event.key === "k" || event.key === "K") {
        if (detail?.prevId) router.push(`/admin/review/${detail.prevId}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, detail, checklist]);

  if (loading) {
    return <ReviewScreenSkeleton />;
  }

  if (error || !question) {
    return (
      <p role="alert" className="text-small text-danger">
        {error ?? messages.errors.internal}
      </p>
    );
  }

  const previewUrl = pdfFile ? `/api/v1/admin/review?id=${question.id}&preview=pdf` : null;

  const infoPanel = (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-h3 font-semibold text-text">
              {messages.adminReview.metadataTitle}
            </h3>
            <StatusBadge
              status={question.status as import("@/components/shared/status-badge").QuestionStatus}
            />
          </div>
          <dl className="flex flex-col gap-1 text-small">
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminReview.course}</dt>
              <dd className="font-medium text-text">
                <span lang="en" className="font-latin tabular-nums">
                  {question.courses.code}
                </span>{" "}
                · {question.courses.nameBn ?? ""}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminReview.exam}</dt>
              <dd className="font-medium text-text">
                <span lang="en" className="font-latin tabular-nums">
                  {question.exams.examYear}
                </span>
                {question.exams.sessionLabel ? ` (${question.exams.sessionLabel})` : ""} ·{" "}
                {kindLabel(question.exams.kind)}
                {question.variant ? ` · ${question.variant}` : ""}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminReview.submitted}</dt>
              <dd className="text-text">{formatDateBn(new Date(question.createdAt))}</dd>
            </div>
          </dl>
          {question.reviewNote ? (
            <p className="text-small text-text-muted">
              <span className="font-medium text-text">{messages.adminReview.uploaderNote}: </span>
              {question.reviewNote}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-2 px-4 py-3">
          <h3 className="text-h3 font-semibold text-text">{messages.adminReview.filesTitle}</h3>
          <ul className="flex flex-col gap-1 text-small">
            {question.questionFiles.map((file) => (
              <li key={file.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">
                  <span lang="en" className="font-latin font-medium uppercase">
                    {file.format}
                  </span>{" "}
                  · <span className="text-text-muted">{file.originalName}</span>
                </span>
                <span className="shrink-0 text-caption text-text-muted tabular-nums">
                  {formatBytes(Number(file.sizeBytes))}
                </span>
              </li>
            ))}
          </ul>
          {otherFiles.length > 0 ? (
            <p className="text-caption text-text-muted">
              {otherFiles.map((f) => f.format.toUpperCase()).join(" · ")}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {question.status === "in_review" ? (
        <Card>
          <CardContent className="flex flex-col gap-2 px-4 py-3">
            <h3 className="text-h3 font-semibold text-text">
              {messages.adminReview.checklistTitle}
            </h3>
            {(
              [
                ["courseMatches", messages.adminReview.checkCourseMatches],
                ["readable", messages.adminReview.checkReadable],
                ["complete", messages.adminReview.checkComplete],
                ["notDuplicate", messages.adminReview.checkNotDuplicate],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-small text-text"
              >
                <Checkbox
                  checked={checklist[key]}
                  onCheckedChange={(checked) =>
                    setChecklist((prev) => ({ ...prev, [key]: checked === true }))
                  }
                  aria-label={label}
                />
                {label}
              </label>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-1 px-4 py-3 text-small text-text-muted">
          <h3 className="text-h3 font-semibold text-text">{messages.adminReview.historyTitle}</h3>
          <p>
            {messages.adminReview.submitted}: {formatDateBn(new Date(question.createdAt))}
          </p>
          {question.reviewedAt ? (
            <p>
              {messages.adminReview.statusRejected}: {formatDateBn(new Date(question.reviewedAt))}
            </p>
          ) : null}
          {question.publishedAt ? (
            <p>
              {messages.adminReview.statusPublished}: {formatDateBn(new Date(question.publishedAt))}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );

  const actionBar =
    question.status === "in_review" ? (
      <div className="flex gap-2">
        <Button type="button" onClick={() => void onApprove()} loading={busy} className="flex-1">
          <Check aria-hidden="true" />
          {messages.adminReview.approve} (A)
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={() => setRejectOpen(true)}
          disabled={busy}
          className="flex-1"
        >
          <X aria-hidden="true" />
          {messages.adminReview.reject} (R)
        </Button>
      </div>
    ) : question.status === "published" ? (
      <Button
        type="button"
        variant="secondary"
        onClick={() => void onUnpublish()}
        loading={busy}
        className="w-full"
      >
        {messages.adminReview.unpublish}
      </Button>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="ghost" size="sm" asChild>
          <Link href="/admin/review">
            <ArrowLeft aria-hidden="true" />
            {messages.adminReview.backToQueue}
          </Link>
        </Button>
        <div className="hidden gap-2 lg:flex">
          {detail?.prevId ? (
            <Button type="button" variant="secondary" size="sm" asChild>
              <Link href={`/admin/review/${detail.prevId}`}>K</Link>
            </Button>
          ) : null}
          {detail?.nextId ? (
            <Button type="button" variant="secondary" size="sm" asChild>
              <Link href={`/admin/review/${detail.nextId}`}>J</Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Small: tabs */}
      <div className="flex gap-2 lg:hidden" role="tablist" aria-label={messages.adminReview.title}>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "file"}
          onClick={() => setMobileTab("file")}
          className={cn(
            "min-h-11 flex-1 rounded-control border px-3 text-small font-medium focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            mobileTab === "file"
              ? "border-primary bg-primary-soft text-primary"
              : "border-border bg-bg text-text",
          )}
        >
          {messages.adminReview.tabFile}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "info"}
          onClick={() => setMobileTab("info")}
          className={cn(
            "min-h-11 flex-1 rounded-control border px-3 text-small font-medium focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            mobileTab === "info"
              ? "border-primary bg-primary-soft text-primary"
              : "border-border bg-bg text-text",
          )}
        >
          {messages.adminReview.tabInfo}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className={cn("flex flex-col gap-2", mobileTab === "info" && "hidden lg:flex")}>
          <div className="flex flex-wrap items-center gap-2">
            {previewUrl ? (
              <>
                <Button type="button" variant="secondary" size="sm" asChild>
                  <a href={previewUrl} target="_blank" rel="noreferrer">
                    <ExternalLink aria-hidden="true" />
                    {messages.adminReview.openInNewTab}
                  </a>
                </Button>
                <Button type="button" variant="ghost" size="sm" asChild>
                  <a href={previewUrl} download>
                    <Download aria-hidden="true" />
                    {messages.adminReview.downloadOriginal}
                  </a>
                </Button>
              </>
            ) : null}
          </div>
          {previewUrl ? (
            <iframe
              title={`${question.courses.code} PDF`}
              src={previewUrl}
              className="h-[60vh] w-full rounded-card border border-border bg-bg lg:h-[70vh]"
            />
          ) : (
            <p className="rounded-card border border-border bg-surface px-4 py-8 text-center text-small text-text-muted">
              {messages.adminReview.previewUnavailable}
            </p>
          )}
        </div>

        <div className={cn("flex flex-col gap-4", mobileTab === "file" && "hidden lg:flex")}>
          {infoPanel}
          <div className="hidden lg:block">{actionBar}</div>
        </div>
      </div>

      {/* Small: sticky bottom action bar */}
      {actionBar ? (
        <div className="sticky bottom-0 z-30 -mx-4 border-t border-border bg-bg px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          {actionBar}
        </div>
      ) : null}

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{messages.adminReview.rejectTitle}</DialogTitle>
            <DialogDescription>{messages.adminReview.rejectReasonHint}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {rejectError ? (
              <p role="alert" className="text-small text-danger">
                {rejectError}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {[
                messages.adminReview.quickReasonBlurry,
                messages.adminReview.quickReasonWrongCourse,
                messages.adminReview.quickReasonIncomplete,
              ].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setRejectReason(reason)}
                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-3 text-small font-medium text-text hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {reason}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="reject-reason">{messages.adminReview.rejectReasonLabel}</Label>
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
              />
              <p className="text-caption text-text-muted tabular-nums">
                {bn.format(rejectReason.trim().length)} / {bn.format(500)}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRejectOpen(false)}
              disabled={busy}
            >
              <X aria-hidden="true" />
              {messages.adminReview.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void onReject()}
              loading={busy}
            >
              <X aria-hidden="true" />
              {messages.adminReview.confirmReject}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ReviewQueueSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}

export function ReviewScreenSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]" aria-hidden="true">
      <div className="h-[60vh] animate-pulse rounded-card bg-surface-2 lg:h-[70vh]" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-card bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
