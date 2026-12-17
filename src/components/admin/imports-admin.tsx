"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, Download, FileUp, Plus, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { getJson, postJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const bn = new Intl.NumberFormat("bn-BD");
const PAGE_SIZE = 20;

type ImportType = "departments" | "course_offerings";
type Step = 1 | 2 | 3;

interface ImportJobRow {
  id: string;
  type: string;
  fileName: string;
  status: string;
  totalRows: number;
  okRows: number;
  failedRows: number;
  createdAt: string;
  finishedAt: string | null;
  users: { id: string; name: string; email: string; role: string } | null;
}

interface ImportListResult {
  rows: ImportJobRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface PreviewRow {
  rowNumber: number;
  ok: boolean;
  errors: string[];
  values: Record<string, string>;
}

interface PreviewResult {
  type: ImportType;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  headerOk: boolean;
  headerError: string | null;
  rows: PreviewRow[];
}

interface RunResult {
  jobId: string;
  type: ImportType;
  totalRows: number;
  okRows: number;
  failedRows: number;
  errors: { row: number; message: string }[];
  status: string;
}

const DEPARTMENT_TEMPLATE =
  "faculty_slug,code,slug,name_bn,name_en,sort_order\nscience,PHY,physics,পদার্থবিজ্ঞান,Physics,1\n";
const COURSE_OFFERING_TEMPLATE =
  "course_code,course_name_bn,course_name_en,credit,department_slug,program_slug,academic_year,semester,syllabus_session,course_type\nECO 101,অর্থনীতি ১০১,Principles of Economics,3,economics,honours,1,1,2023-24,core\n";

function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function statusLabel(status: string): string {
  if (status === "pending") return messages.adminImports.statusPending;
  if (status === "running") return messages.adminImports.statusRunning;
  if (status === "completed") return messages.adminImports.statusCompleted;
  return messages.adminImports.statusFailed;
}

function statusVariant(status: string): "neutral" | "primary" | "success" | "danger" {
  if (status === "completed") return "success";
  if (status === "failed") return "danger";
  if (status === "running") return "primary";
  return "neutral";
}

export function ImportsAdmin() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [jobs, setJobs] = useState<ImportJobRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [type, setType] = useState<ImportType>("departments");
  const [file, setFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    const result = await getJson<ImportListResult>(
      `/api/v1/admin/imports?page=${page}&pageSize=${PAGE_SIZE}`,
    );
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setJobs(result.data.rows);
    setTotal(result.data.total);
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

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const openWizard = (): void => {
    setStep(1);
    setType("departments");
    setFile(null);
    setCsvText("");
    setPreview(null);
    setWizardError(null);
    setResult(null);
    setWizardOpen(true);
  };

  const closeWizard = (): void => {
    setWizardOpen(false);
    setStep(1);
    setFile(null);
    setCsvText("");
    setPreview(null);
    setWizardError(null);
    setResult(null);
  };

  const onFileChange = async (selected: File | null): Promise<void> => {
    setFile(selected);
    setPreview(null);
    setWizardError(null);
    if (!selected) {
      setCsvText("");
      return;
    }
    const text = await selected.text();
    setCsvText(text);
  };

  const onValidate = async (): Promise<void> => {
    if (!file || !csvText.trim()) {
      setWizardError(messages.adminImports.fileEmpty);
      return;
    }
    setValidating(true);
    setWizardError(null);
    const result = await postJson<PreviewResult>("/api/v1/admin/imports?action=preview", {
      type,
      fileName: file.name,
      csv: csvText,
    });
    setValidating(false);
    if (!result.ok || !result.data) {
      setWizardError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setPreview(result.data);
    if (!result.data.headerOk) {
      setWizardError(result.data.headerError ?? messages.adminImports.headerInvalid);
      return;
    }
    setStep(3);
  };

  const onRunImport = async (): Promise<void> => {
    if (!file) return;
    setImporting(true);
    setWizardError(null);
    const result = await postJson<RunResult>("/api/v1/admin/imports", {
      type,
      fileName: file.name,
      csv: csvText,
    });
    setImporting(false);
    if (!result.ok || !result.data) {
      setWizardError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setResult(result.data);
    if (result.data.failedRows === 0) {
      toast.success(messages.adminImports.importDone);
    } else if (result.data.okRows > 0) {
      toast.success(messages.adminImports.importPartial);
    } else {
      toast.error(messages.adminImports.importFailed, { duration: Infinity });
    }
    await load();
  };

  const downloadErrors = (): void => {
    if (!result || result.errors.length === 0) return;
    const lines = ["row,message"];
    for (const err of result.errors) {
      lines.push(`${err.row},"${err.message.replace(/"/g, '""')}"`);
    }
    downloadCsv("import-errors.csv", lines.join("\n"));
  };

  const downloadPreviewErrors = (): void => {
    if (!preview) return;
    const lines = ["row,message"];
    for (const row of preview.rows) {
      if (!row.ok) {
        lines.push(`${row.rowNumber},"${row.errors.join("; ").replace(/"/g, '""')}"`);
      }
    }
    downloadCsv("import-errors.csv", lines.join("\n"));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-h3 font-semibold text-text">{messages.adminImports.historyTitle}</h3>
        <Button type="button" onClick={openWizard}>
          <Plus aria-hidden="true" />
          {messages.adminImports.newImport}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <ImportsSkeleton />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<UploadCloud aria-hidden="true" />}
          title={messages.adminImports.emptyTitle}
          description={messages.adminImports.emptyHint}
          action={
            <Button type="button" onClick={openWizard}>
              <Plus aria-hidden="true" />
              {messages.adminImports.newImport}
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminImports.date}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminImports.type}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminImports.file}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminImports.rows}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminImports.status}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminImports.who}
                  </th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr
                    key={job.id}
                    className="border-b border-border last:border-b-0 hover:bg-surface"
                  >
                    <td className="px-4 py-3 text-text-muted">
                      {formatDateBn(new Date(job.createdAt))}
                    </td>
                    <td className="px-4 py-3">
                      {job.type === "departments"
                        ? messages.adminImports.typeDepartments
                        : messages.adminImports.typeCourseOfferings}
                    </td>
                    <td className="px-4 py-3">
                      <span lang="en" className="font-latin">
                        {job.fileName}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {bn.format(job.okRows)} / {bn.format(job.totalRows)}
                      {job.failedRows > 0 ? (
                        <span className="text-danger"> · {bn.format(job.failedRows)}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(job.status)}>{statusLabel(job.status)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-text-muted">{job.users?.name ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {jobs.map((job) => (
              <li key={job.id}>
                <Card className="py-0">
                  <CardContent className="flex flex-col gap-1 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        lang="en"
                        className="min-w-0 truncate font-latin text-small font-medium text-text"
                      >
                        {job.fileName}
                      </span>
                      <Badge variant={statusVariant(job.status)}>{statusLabel(job.status)}</Badge>
                    </div>
                    <p className="text-caption text-text-muted">
                      {job.type === "departments"
                        ? messages.adminImports.typeDepartments
                        : messages.adminImports.typeCourseOfferings}{" "}
                      · {formatDateBn(new Date(job.createdAt))} · {job.users?.name ?? "—"}
                    </p>
                    <p className="text-caption text-text-muted tabular-nums">
                      {bn.format(job.okRows)} / {bn.format(job.totalRows)}
                      {job.failedRows > 0 ? (
                        <span className="text-danger"> · {bn.format(job.failedRows)}</span>
                      ) : null}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}

      {wizardOpen ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--overlay)] sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={messages.adminImports.newImport}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-panel bg-bg shadow-2 sm:rounded-panel"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h3 className="text-h3 font-semibold text-text">{messages.adminImports.newImport}</h3>
              <button
                type="button"
                aria-label={messages.adminImports.cancel}
                onClick={closeWizard}
                className="inline-flex size-11 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <ol
              className="flex items-center gap-2 border-b border-border px-4 py-3"
              aria-label={messages.adminImports.stepType}
            >
              {[
                { n: 1 as Step, label: messages.adminImports.step1Title },
                { n: 2 as Step, label: messages.adminImports.step2Title },
                { n: 3 as Step, label: messages.adminImports.step3Title },
              ].map((item) => (
                <li
                  key={item.n}
                  aria-current={step === item.n ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-2 text-small font-medium",
                    step === item.n
                      ? "text-primary"
                      : step > item.n
                        ? "text-success"
                        : "text-text-muted",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full border text-caption font-semibold",
                      step === item.n
                        ? "border-primary bg-primary text-primary-contrast"
                        : step > item.n
                          ? "border-success bg-success-soft text-success"
                          : "border-border bg-surface text-text-muted",
                    )}
                  >
                    {step > item.n ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      bn.format(item.n)
                    )}
                  </span>
                  <span className="hidden sm:inline">{item.label}</span>
                </li>
              ))}
            </ol>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {wizardError ? (
                <p role="alert" className="mb-3 text-small text-danger">
                  {wizardError}
                </p>
              ) : null}

              {step === 1 ? (
                <div className="flex flex-col gap-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setType("departments")}
                      aria-pressed={type === "departments"}
                      className={cn(
                        "rounded-card border p-4 text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                        type === "departments"
                          ? "border-primary bg-primary-soft"
                          : "border-border bg-bg hover:bg-surface",
                      )}
                    >
                      <span className="block font-semibold text-text">
                        {messages.adminImports.typeDepartments}
                      </span>
                      <span className="mt-1 block text-small text-text-muted">
                        {messages.adminImports.departmentsDesc}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setType("course_offerings")}
                      aria-pressed={type === "course_offerings"}
                      className={cn(
                        "rounded-card border p-4 text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                        type === "course_offerings"
                          ? "border-primary bg-primary-soft"
                          : "border-border bg-bg hover:bg-surface",
                      )}
                    >
                      <span className="block font-semibold text-text">
                        {messages.adminImports.typeCourseOfferings}
                      </span>
                      <span className="mt-1 block text-small text-text-muted">
                        {messages.adminImports.courseOfferingsDesc}
                      </span>
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      downloadCsv(
                        type === "departments"
                          ? "departments-template.csv"
                          : "course-offerings-template.csv",
                        type === "departments" ? DEPARTMENT_TEMPLATE : COURSE_OFFERING_TEMPLATE,
                      )
                    }
                  >
                    <Download aria-hidden="true" />
                    {messages.adminImports.downloadTemplate}
                  </Button>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="flex flex-col gap-3">
                  <div
                    className="flex flex-col items-center gap-2 rounded-panel border border-dashed border-border bg-surface px-4 py-8 text-center"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const dropped = event.dataTransfer.files[0];
                      if (dropped) void onFileChange(dropped);
                    }}
                  >
                    <UploadCloud aria-hidden="true" className="size-8 text-text-muted" />
                    <p className="text-small text-text-muted">{messages.adminImports.dropHint}</p>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <FileUp aria-hidden="true" />
                      {messages.adminImports.chooseFile}
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      className="sr-only"
                      aria-label={messages.adminImports.chooseFile}
                      onChange={(event) => void onFileChange(event.target.files?.[0] ?? null)}
                    />
                    {file ? (
                      <p className="text-small font-medium text-text">
                        {messages.adminImports.fileSelected}:{" "}
                        <span lang="en" className="font-latin">
                          {file.name}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  {preview ? (
                    <div className="flex flex-col gap-3">
                      <p className="text-small text-text">
                        {messages.adminImports.totalRows}: {bn.format(preview.totalRows)} ·{" "}
                        {messages.adminImports.validRows}: {bn.format(preview.validRows)} ·{" "}
                        {messages.adminImports.invalidRows}: {bn.format(preview.invalidRows)}
                      </p>
                      <p className="text-small font-semibold text-text">
                        {messages.adminImports.previewTitle}
                      </p>
                      <ul className="flex flex-col gap-2">
                        {preview.rows.map((row) => (
                          <li
                            key={row.rowNumber}
                            className="flex items-start gap-2 rounded-control border border-border bg-surface px-3 py-2"
                          >
                            {row.ok ? (
                              <Check
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-success"
                              />
                            ) : (
                              <X
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-danger"
                              />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-caption text-text-muted tabular-nums">
                                {bn.format(row.rowNumber)}
                              </span>
                              <span className="block truncate text-small text-text">
                                {Object.values(row.values).filter(Boolean).slice(0, 3).join(" · ")}
                              </span>
                              {!row.ok ? (
                                <span className="block text-caption text-danger">
                                  {row.errors.join("; ")}
                                </span>
                              ) : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {preview.invalidRows > 0 ? (
                        <Button type="button" variant="secondary" onClick={downloadPreviewErrors}>
                          <Download aria-hidden="true" />
                          {messages.adminImports.downloadErrors}
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {step === 3 ? (
                <div className="flex flex-col gap-3">
                  {result ? (
                    <>
                      <p className="text-small text-text">
                        {messages.adminImports.totalRows}: {bn.format(result.totalRows)} ·{" "}
                        {messages.adminImports.validRows}: {bn.format(result.okRows)} ·{" "}
                        {messages.adminImports.invalidRows}: {bn.format(result.failedRows)}
                      </p>
                      {result.errors.length > 0 ? (
                        <>
                          <ul className="flex flex-col gap-2">
                            {result.errors.slice(0, 20).map((err) => (
                              <li
                                key={err.row}
                                className="flex items-start gap-2 rounded-control border border-border bg-surface px-3 py-2 text-small text-danger"
                              >
                                <AlertTriangle
                                  aria-hidden="true"
                                  className="mt-0.5 size-4 shrink-0"
                                />
                                <span>
                                  {bn.format(err.row)}: {err.message}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <Button type="button" variant="secondary" onClick={downloadErrors}>
                            <Download aria-hidden="true" />
                            {messages.adminImports.downloadErrors}
                          </Button>
                        </>
                      ) : null}
                    </>
                  ) : preview ? (
                    <p className="text-small text-text">
                      {messages.adminImports.totalRows}: {bn.format(preview.totalRows)} ·{" "}
                      {messages.adminImports.validRows}: {bn.format(preview.validRows)} ·{" "}
                      {messages.adminImports.invalidRows}: {bn.format(preview.invalidRows)}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
              <div className="flex gap-2">
                {step > 1 && !result ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStep((step - 1) as Step)}
                  >
                    <ArrowLeft aria-hidden="true" />
                    {messages.adminImports.back}
                  </Button>
                ) : null}
                <Button type="button" variant="ghost" onClick={closeWizard} disabled={importing}>
                  <X aria-hidden="true" />
                  {messages.adminImports.cancel}
                </Button>
              </div>
              <div className="flex gap-2">
                {step === 1 ? (
                  <Button type="button" onClick={() => setStep(2)}>
                    {messages.adminImports.next}
                  </Button>
                ) : null}
                {step === 2 ? (
                  <Button
                    type="button"
                    onClick={() => void onValidate()}
                    loading={validating}
                    disabled={!file}
                  >
                    {messages.adminImports.validate}
                  </Button>
                ) : null}
                {step === 3 && !result ? (
                  <Button type="button" onClick={() => void onRunImport()} loading={importing}>
                    {messages.adminImports.runImport}
                  </Button>
                ) : null}
                {result ? (
                  <>
                    <Button type="button" variant="secondary" onClick={closeWizard}>
                      {messages.adminImports.viewHistory}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setResult(null);
                        setStep(1);
                        setFile(null);
                        setCsvText("");
                        setPreview(null);
                      }}
                    >
                      {messages.adminImports.newImportAgain}
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ImportsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="flex items-center justify-between gap-3">
        <div className="h-8 w-48 animate-pulse rounded-control bg-surface-2" />
        <div className="h-12 w-40 animate-pulse rounded-control bg-surface-2" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
