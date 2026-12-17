"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, EyeOff, FileText, Pencil, Send, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { StatusBadge, type QuestionStatus } from "@/components/shared/status-badge";
import { getJson, postJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";

const bn = new Intl.NumberFormat("bn-BD");

interface DetailFile {
  id: string;
  format: string;
  originalName: string;
  mimeType: string;
  sizeBytes: string;
  sha256: string;
  uploadedBy: string;
  createdAt: string;
}

interface DetailQuestion {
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
  questionFiles: DetailFile[];
}

interface HistoryRow {
  id: string;
  action: string;
  createdAt: string;
  actorName: string | null;
}

interface DetailResult {
  question: DetailQuestion;
  history: HistoryRow[];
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

function historyLabel(action: string): string {
  switch (action) {
    case "question.draft.create":
      return messages.adminQuestions.historyCreated;
    case "question.draft.update":
      return messages.adminQuestions.historyUpdated;
    case "question.submit":
      return messages.adminQuestions.historySubmitted;
    case "question.publish":
      return messages.adminQuestions.historyPublished;
    case "question.reject":
      return messages.adminQuestions.historyRejected;
    case "question.unpublish":
      return messages.adminQuestions.historyUnpublished;
    case "question.file.attach":
      return messages.adminQuestions.historyFileAttached;
    case "question.file.replace":
      return messages.adminQuestions.historyFileReplaced;
    case "question.file.remove":
      return messages.adminQuestions.historyFileRemoved;
    default:
      return action;
  }
}

export function QuestionDetailAdmin({ id, isSuperAdmin }: { id: string; isSuperAdmin: boolean }) {
  const [detail, setDetail] = useState<DetailResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState<DetailFile | null>(null);
  const [replaceBusy, setReplaceBusy] = useState(false);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getJson<DetailResult>(`/api/v1/admin/questions/${id}`);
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
  const isDraft = question?.status === "draft";
  const isPublished = question?.status === "published";
  const canReplace = isSuperAdmin && isPublished;

  const onSubmitForReview = async (): Promise<void> => {
    if (!question) return;
    setBusy(true);
    const result = await postJson(`/api/v1/admin/questions/${question.id}/submit`, {
      action: "submit_for_review",
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminQuestions.submitted);
    await load();
  };

  const onUnpublish = async (): Promise<void> => {
    if (!question) return;
    setBusy(true);
    const result = await postJson(`/api/v1/admin/questions?action=unpublish`, {
      ids: [question.id],
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminQuestions.unpublished);
    await load();
  };

  const onPickReplace = (file: File | null): void => {
    if (!file || !replaceTarget || !question) return;
    void (async () => {
      setReplaceBusy(true);
      setReplaceError(null);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("format", replaceTarget.format);
      try {
        const response = await fetch(`/api/v1/admin/questions/${question.id}`, {
          method: "POST",
          body: formData,
        });
        const payload = (await response.json()) as {
          data?: unknown;
          error?: { message: string };
        };
        setReplaceBusy(false);
        if (!response.ok || !payload.data) {
          setReplaceError(payload.error?.message ?? messages.adminUpload.fileInvalid);
          return;
        }
        toast.success(messages.adminQuestions.replaced);
        setReplaceTarget(null);
        await load();
      } catch {
        setReplaceBusy(false);
        setReplaceError(messages.errors.internal);
      }
    })();
  };

  if (loading) {
    return <QuestionDetailSkeleton />;
  }

  if (error || !question) {
    return (
      <p role="alert" className="text-small text-danger">
        {error ?? messages.errors.internal}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" size="sm" asChild>
          <Link href="/admin/questions">
            <ArrowLeft aria-hidden="true" />
            {messages.adminQuestions.backToList}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={question.status as QuestionStatus} />
          {isDraft ? (
            <>
              <Button type="button" size="sm" asChild>
                <Link href={`/admin/questions/new?draftId=${question.id}&focus=1`}>
                  <Pencil aria-hidden="true" />
                  {messages.adminQuestions.resumeDraft}
                </Link>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => void onSubmitForReview()}
                loading={busy}
              >
                <Send aria-hidden="true" />
                {messages.adminQuestions.submitForReview}
              </Button>
            </>
          ) : null}
          {isPublished && isSuperAdmin ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void onUnpublish()}
              loading={busy}
            >
              <EyeOff aria-hidden="true" />
              {messages.adminQuestions.unpublish}
            </Button>
          ) : null}
        </div>
      </div>

      <div>
        <h3 className="text-h3 font-semibold text-text">
          <span lang="en" className="font-latin tabular-nums">
            {question.courses.code}
          </span>{" "}
          · {question.courses.nameBn ?? ""}
        </h3>
        <p className="text-small text-text-muted">
          <span lang="en" className="font-latin tabular-nums">
            {question.exams.examYear}
          </span>
          {question.exams.sessionLabel ? ` (${question.exams.sessionLabel})` : ""} ·{" "}
          {kindLabel(question.exams.kind)}
          {question.variant ? ` · ${question.variant}` : ""}
        </p>
      </div>

      <Tabs defaultValue="info" className="flex flex-col gap-4">
        <TabsList variant="line" className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="info">{messages.adminQuestions.tabInfo}</TabsTrigger>
          <TabsTrigger value="files">{messages.adminQuestions.tabFiles}</TabsTrigger>
          <TabsTrigger value="history">{messages.adminQuestions.tabHistory}</TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>{messages.adminQuestions.tabInfo}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="flex flex-col gap-2 text-small">
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.course}</dt>
                  <dd className="font-medium text-text">
                    <span lang="en" className="font-latin tabular-nums">
                      {question.courses.code}
                    </span>{" "}
                    · {question.courses.nameBn ?? ""}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.exam}</dt>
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
                  <dt className="text-text-muted">{messages.adminQuestions.slug}</dt>
                  <dd className="font-latin text-text">{question.slug}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.created}</dt>
                  <dd className="text-text">{formatDateBn(new Date(question.createdAt))}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.downloads}</dt>
                  <dd className="text-text tabular-nums">{bn.format(question.downloadCount)}</dd>
                </div>
                {question.publishedAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">{messages.adminQuestions.publishedAt}</dt>
                    <dd className="text-text">{formatDateBn(new Date(question.publishedAt))}</dd>
                  </div>
                ) : null}
                {question.reviewedAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">{messages.adminQuestions.reviewedAt}</dt>
                    <dd className="text-text">{formatDateBn(new Date(question.reviewedAt))}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-4 flex flex-col gap-1">
                <p className="text-small font-medium text-text">
                  {messages.adminQuestions.reviewNote}
                </p>
                <p className="text-small text-text-muted">
                  {question.reviewNote ?? messages.adminQuestions.noReviewNote}
                </p>
              </div>
              {isDraft ? (
                <p className="mt-4 text-small text-text-muted">
                  {messages.adminQuestions.editDraftHint}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files">
          <Card>
            <CardHeader>
              <CardTitle>{messages.adminQuestions.tabFiles}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {question.questionFiles.length === 0 ? (
                <p className="text-small text-text-muted">{messages.adminQuestions.noFiles}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {question.questionFiles.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center gap-2 rounded-card border border-border bg-bg px-3 py-2"
                    >
                      <FileText aria-hidden="true" className="size-5 shrink-0 text-primary" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-small font-medium text-text">
                          <span lang="en" className="font-latin uppercase">
                            {file.format}
                          </span>{" "}
                          · {file.originalName}
                        </span>
                        <span className="block text-caption text-text-muted tabular-nums">
                          {formatBytes(Number(file.sizeBytes))} ·{" "}
                          {formatDateBn(new Date(file.createdAt))}
                        </span>
                      </span>
                      <Badge variant="neutral">
                        <span lang="en" className="font-latin uppercase">
                          {file.format}
                        </span>
                      </Badge>
                      {canReplace ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setReplaceTarget(file);
                            setReplaceError(null);
                          }}
                        >
                          {messages.adminQuestions.replaceFile}
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              {isDraft ? (
                <p className="text-small text-text-muted">
                  {messages.adminQuestions.editDraftHint}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>{messages.adminQuestions.tabHistory}</CardTitle>
            </CardHeader>
            <CardContent>
              {detail.history.length === 0 ? (
                <p className="text-small text-text-muted">{messages.adminQuestions.historyEmpty}</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {detail.history.map((row) => (
                    <li key={row.id} className="flex items-start gap-2 text-small">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <Check aria-hidden="true" className="size-3" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-text">
                          {historyLabel(row.action)}
                        </span>
                        <span className="block text-caption text-text-muted">
                          {formatDateBn(new Date(row.createdAt))}
                          {row.actorName ? ` · ${row.actorName}` : ""}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <input
        ref={fileInputRef}
        type="file"
        className="sr-only"
        aria-label={messages.adminQuestions.replaceFile}
        onChange={(event) => onPickReplace(event.target.files?.[0] ?? null)}
      />

      <ConfirmDialog
        open={replaceTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReplaceTarget(null);
            setReplaceError(null);
          }
        }}
        title={messages.adminQuestions.replaceConfirmTitle}
        description={messages.adminQuestions.replaceConfirmBody}
        confirmLabel={messages.adminQuestions.replaceConfirm}
        loading={replaceBusy}
        onConfirm={() => fileInputRef.current?.click()}
      />

      {replaceError ? (
        <p role="alert" className="text-small text-danger">
          {replaceError}
        </p>
      ) : null}

      {canReplace ? (
        <p className="flex items-center gap-2 text-caption text-text-muted">
          <UploadCloud aria-hidden="true" className="size-4" />
          {messages.adminQuestions.replaceFile}
        </p>
      ) : null}
    </div>
  );
}

export function QuestionDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-8 w-56 animate-pulse rounded-control bg-surface-2" />
      <div className="h-64 animate-pulse rounded-card bg-surface-2" />
    </div>
  );
}
