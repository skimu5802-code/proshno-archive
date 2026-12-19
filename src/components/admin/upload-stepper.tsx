"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Loader2,
  Plus,
  Save,
  Search,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { deleteJson, getJson, patchJson, postJson } from "@/lib/api-client";
import { normalizeCourseCode } from "@/lib/course-code";
import { messages } from "@/lib/messages";

type Step = 1 | 2 | 3 | 4;
type ExamKind = "regular" | "improvement" | "special";
type FileFormat = "pdf" | "docx" | "md";

interface CourseOption {
  id: string;
  code: string;
  nameBn: string | null;
  nameEn: string | null;
  courseOfferings: { departments: { id: string; nameBn: string } }[];
}

interface ExamOption {
  id: string;
  examYear: number;
  sessionLabel: string | null;
  kind: ExamKind;
}

interface FileCheck {
  id: "type" | "size" | "readable" | "duplicate";
  ok: boolean;
  code: string;
}

interface AttachedFile {
  id: string;
  format: FileFormat;
  originalName: string;
  sizeBytes: string;
  sha256: string;
}

interface Draft {
  id: string;
  courseId: string;
  examId: string;
  variant: string;
  slug: string;
  status: string;
  courses: { id: string; code: string; nameBn: string | null; nameEn: string | null };
  exams: { id: string; examYear: number; sessionLabel: string | null; kind: ExamKind };
  questionFiles: AttachedFile[];
}

const bn = new Intl.NumberFormat("bn-BD");

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bn.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${bn.format(Math.round(bytes / 1024))} KB`;
  return `${bn.format(Math.round((bytes / (1024 * 1024)) * 10) / 10)} MB`;
}

function suggestedSession(year: number): string {
  const short = String(year).slice(2);
  const next = String(year + 1).slice(2);
  return `${short}-${next}`;
}

// Mirrors ck_exams_year in db/0001_init.sql and examInputSchema in validators/question.ts.
const MIN_EXAM_YEAR = 1990;
const CURRENT_EXAM_YEAR = new Date().getFullYear();

/** Recent years first; years already used in the DB are kept even if older. */
function examYearOptions(recent: ExamOption[]): number[] {
  const years = new Set<number>();
  for (let year = CURRENT_EXAM_YEAR; year >= Math.max(MIN_EXAM_YEAR, CURRENT_EXAM_YEAR - 29); year--) {
    years.add(year);
  }
  for (const exam of recent) {
    if (exam.examYear >= MIN_EXAM_YEAR && exam.examYear <= CURRENT_EXAM_YEAR) {
      years.add(exam.examYear);
    }
  }
  return [...years].sort((a, b) => b - a);
}

const CHECK_LABEL: Record<FileCheck["id"], string> = {
  type: messages.adminUpload.checkType,
  size: messages.adminUpload.checkSize,
  readable: messages.adminUpload.checkReadable,
  duplicate: messages.adminUpload.checkDuplicate,
};

const CHECK_MESSAGE: Record<string, string> = {
  wrong_type: messages.adminUpload.wrongType,
  too_large: messages.adminUpload.tooLarge,
  encrypted: messages.adminUpload.encrypted,
  corrupt: messages.adminUpload.corrupt,
  duplicate_hash: messages.adminUpload.duplicateHash,
};

export function UploadStepper({
  isSuperAdmin,
  initialDraftId,
}: {
  isSuperAdmin: boolean;
  initialDraftId?: string;
}) {
  const [step, setStep] = useState<Step>(1);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [autosaveState, setAutosaveState] = useState<"idle" | "saving" | "saved">("idle");

  const [courseSearch, setCourseSearch] = useState("");
  const [courseOptions, setCourseOptions] = useState<CourseOption[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<CourseOption | null>(null);
  const [courseSheetOpen, setCourseSheetOpen] = useState(false);
  const [newCourseForm, setNewCourseForm] = useState({
    code: "",
    nameBn: "",
    nameEn: "",
    credit: "",
  });
  const [newCourseDuplicate, setNewCourseDuplicate] = useState<{ id: string; code: string } | null>(
    null,
  );
  const [creatingCourse, setCreatingCourse] = useState(false);

  const [examYear, setExamYear] = useState(String(CURRENT_EXAM_YEAR));
  const [sessionLabel, setSessionLabel] = useState(suggestedSession(CURRENT_EXAM_YEAR));
  const [sessionEdited, setSessionEdited] = useState(false);
  const [kind, setKind] = useState<ExamKind>("regular");
  const [variant, setVariant] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [recentExams, setRecentExams] = useState<ExamOption[]>([]);
  const [duplicateIdentity, setDuplicateIdentity] = useState<{ id: string; slug: string } | null>(
    null,
  );

  const [files, setFiles] = useState<Partial<Record<FileFormat, AttachedFile>>>({});
  const [checks, setChecks] = useState<Partial<Record<FileFormat, FileCheck[]>>>({});
  const [uploading, setUploading] = useState<FileFormat | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [duplicateOf, setDuplicateOf] = useState<
    Partial<Record<FileFormat, { slug: string } | null>>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [keepPrefilled, setKeepPrefilled] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const loadCourses = useCallback(async (term: string) => {
    const result = await getJson<CourseOption[]>(
      `/api/v1/admin/questions/upload-courses?search=${encodeURIComponent(term)}&limit=20`,
    );
    if (result.ok && result.data) {
      setCourseOptions(result.data);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await loadCourses("");
      const result = await getJson<ExamOption[]>("/api/v1/admin/questions/upload-exams");
      if (!cancelled && result.ok && result.data) setRecentExams(result.data);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadCourses]);

  useEffect(() => {
    if (!initialDraftId) return;
    let cancelled = false;
    void getJson<Draft>(`/api/v1/admin/questions/drafts/${initialDraftId}`).then((result) => {
      if (cancelled || !result.ok || !result.data) return;
      const loaded = result.data;
      setDraft(loaded);
      setSelectedCourse({
        id: loaded.courses.id,
        code: loaded.courses.code,
        nameBn: loaded.courses.nameBn,
        nameEn: loaded.courses.nameEn,
        courseOfferings: [],
      });
      setExamYear(String(loaded.exams.examYear));
      setSessionLabel(loaded.exams.sessionLabel ?? "");
      setSessionEdited(Boolean(loaded.exams.sessionLabel));
      setKind(loaded.exams.kind);
      setVariant(loaded.variant);
      const nextFiles: Partial<Record<FileFormat, AttachedFile>> = {};
      for (const row of loaded.questionFiles) {
        nextFiles[row.format] = row;
      }
      setFiles(nextFiles);
      setStep(loaded.questionFiles.some((f) => f.format === "pdf") ? 4 : 3);
      setAutosaveState("saved");
    });
    return () => {
      cancelled = true;
    };
  }, [initialDraftId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCourses(courseSearch), 250);
    return () => window.clearTimeout(timer);
  }, [courseSearch, loadCourses]);

  useEffect(() => {
    if (!courseSheetOpen) return;
    const code = newCourseForm.code.trim();
    if (code.length < 2) {
      let cancelledShort = false;
      void (async () => {
        if (cancelledShort) return;
        setNewCourseDuplicate(null);
      })();
      return () => {
        cancelledShort = true;
      };
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void getJson<{ id: string; code: string } | null>(
        `/api/v1/admin/courses/by-code?code=${encodeURIComponent(code)}`,
      ).then((result) => {
        if (!cancelled) {
          setNewCourseDuplicate(result.ok && result.data ? result.data : null);
        }
      });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [newCourseForm.code, courseSheetOpen]);

  const examYears = useMemo(() => examYearOptions(recentExams), [recentExams]);

  const examPayload = useMemo(
    () => ({
      examYear: Number(examYear) || CURRENT_EXAM_YEAR,
      sessionLabel: sessionLabel.trim() || null,
      kind,
    }),
    [examYear, sessionLabel, kind],
  );

  useEffect(() => {
    if (step !== 2 || !selectedCourse || !examYear) {
      let cancelledShort = false;
      void (async () => {
        if (cancelledShort) return;
        setDuplicateIdentity(null);
      })();
      return () => {
        cancelledShort = true;
      };
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void postJson<{ id: string; slug: string } | null>("/api/v1/admin/questions/upload-check", {
        courseId: selectedCourse.id,
        exam: examPayload,
        variant: variant.trim(),
      }).then((result) => {
        if (!cancelled) {
          setDuplicateIdentity(result.ok && result.data ? result.data : null);
        }
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [step, selectedCourse, examYear, examPayload, variant]);

  const autosave = useCallback(
    async (nextDraft: Draft) => {
      setAutosaveState("saving");
      const result = await patchJson<Draft>(`/api/v1/admin/questions/drafts/${nextDraft.id}`, {
        courseId: selectedCourse?.id ?? nextDraft.courseId,
        exam: examPayload,
        variant: variant.trim(),
      });
      if (result.ok && result.data) {
        setDraft(result.data);
        setAutosaveState("saved");
        toast.success(messages.adminUpload.draftSaved);
      } else {
        setAutosaveState("idle");
      }
    },
    [selectedCourse, examPayload, variant],
  );

  const ensureDraft = async (): Promise<Draft | null> => {
    if (draft) {
      await autosave(draft);
      return draft;
    }
    if (!selectedCourse) return null;
    const result = await postJson<Draft>("/api/v1/admin/questions/drafts", {
      courseId: selectedCourse.id,
      exam: examPayload,
      variant: variant.trim(),
    });
    if (!result.ok || !result.data) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return null;
    }
    setDraft(result.data);
    setAutosaveState("saved");
    return result.data;
  };

  const goNext = async (): Promise<void> => {
    if (step === 1) {
      if (!selectedCourse) return;
      setStep(2);
      return;
    }
    if (step === 2) {
      if (duplicateIdentity) return;
      if (!examYear) return;
      const created = await ensureDraft();
      if (!created) return;
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!files.pdf) {
        setFileError(messages.adminUpload.pdfRequired);
        return;
      }
      setStep(4);
    }
  };

  const goBack = (): void => {
    setStep((prev) => (prev > 1 ? ((prev - 1) as Step) : prev));
  };

  const onCreateCourse = async (): Promise<void> => {
    setCreatingCourse(true);
    const result = await postJson<CourseOption>("/api/v1/admin/courses", {
      code: newCourseForm.code.trim(),
      nameBn: newCourseForm.nameBn.trim() || null,
      nameEn: newCourseForm.nameEn.trim() || null,
      credit: newCourseForm.credit.trim() ? Number(newCourseForm.credit) : null,
    });
    setCreatingCourse(false);
    if (!result.ok || !result.data) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    const created = result.data;
    setSelectedCourse({
      id: String(created.id),
      code: created.code,
      nameBn: created.nameBn ?? null,
      nameEn: created.nameEn ?? null,
      courseOfferings: [],
    });
    setCourseSheetOpen(false);
    await loadCourses("");
  };

  const onPickFile = async (format: FileFormat, file: File | null): Promise<void> => {
    if (!file || !draft) return;
    setFileError(null);
    setUploading(format);
    abortRef.current = new AbortController();

    const formData = new FormData();
    formData.append("file", file);
    formData.append("format", format);

    try {
      const response = await fetch(`/api/v1/admin/questions/drafts/${draft.id}/files`, {
        method: "POST",
        body: formData,
        signal: abortRef.current.signal,
      });
      const payload = (await response.json()) as {
        data?: {
          file: AttachedFile;
          checks: FileCheck[];
          duplicateOf: { slug: string } | null;
        };
        error?: { message: string; details?: { code?: string; checks?: FileCheck[] } };
      };
      setUploading(null);
      if (!response.ok || !payload.data) {
        const details = payload.error?.details;
        if (details?.checks) {
          setChecks((prev) => ({ ...prev, [format]: details.checks as FileCheck[] }));
        }
        setFileError(
          details?.code
            ? (CHECK_MESSAGE[details.code] ??
                payload.error?.message ??
                messages.adminUpload.fileInvalid)
            : (payload.error?.message ?? messages.adminUpload.fileInvalid),
        );
        return;
      }
      setFiles((prev) => ({ ...prev, [format]: payload.data?.file as AttachedFile }));
      setChecks((prev) => ({ ...prev, [format]: payload.data?.checks ?? [] }));
      setDuplicateOf((prev) => ({ ...prev, [format]: payload.data?.duplicateOf ?? null }));
      const refreshed = await getJson<Draft>(`/api/v1/admin/questions/drafts/${draft.id}`);
      if (refreshed.ok && refreshed.data) {
        setDraft(refreshed.data);
        const nextFiles: Partial<Record<FileFormat, AttachedFile>> = {};
        for (const row of refreshed.data.questionFiles) {
          nextFiles[row.format] = row;
        }
        setFiles(nextFiles);
      }
    } catch {
      setUploading(null);
      setFileError(messages.errors.internal);
    }
  };

  const onRemoveFile = async (format: FileFormat): Promise<void> => {
    if (!draft) return;
    const result = await deleteJson(`/api/v1/admin/questions/drafts/${draft.id}/files/${format}`);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    setFiles((prev) => {
      const next = { ...prev };
      delete next[format];
      return next;
    });
    setChecks((prev) => {
      const next = { ...prev };
      delete next[format];
      return next;
    });
  };

  const onSubmit = async (
    action: "submit_for_review" | "publish" | "keep_draft",
  ): Promise<void> => {
    if (!draft) return;
    setSubmitting(true);
    const result = await postJson(`/api/v1/admin/questions/drafts/${draft.id}/submit`, { action });
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminUpload.successTitle);
    setDone(true);
  };

  const resetForAnother = (): void => {
    setDone(false);
    setDraft(null);
    setFiles({});
    setChecks({});
    setDuplicateOf({});
    setStep(1);
    if (!keepPrefilled) {
      setSelectedCourse(null);
      setCourseSearch("");
      setExamYear(String(CURRENT_EXAM_YEAR));
      setSessionLabel(suggestedSession(CURRENT_EXAM_YEAR));
      setSessionEdited(false);
      setKind("regular");
      setVariant("");
    }
  };

  const steps = [
    { n: 1 as Step, label: messages.adminUpload.stepCourse },
    { n: 2 as Step, label: messages.adminUpload.stepExam },
    { n: 3 as Step, label: messages.adminUpload.stepFiles },
    { n: 4 as Step, label: messages.adminUpload.stepSubmit },
  ];

  const summaryCourse = selectedCourse ?? draft?.courses;
  const summaryExam = draft?.exams;

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-card border border-border bg-bg px-6 py-12 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
          <Check aria-hidden="true" className="size-8" />
        </span>
        <h2 className="text-h2 font-bold text-text">{messages.adminUpload.successTitle}</h2>
        <p className="text-small text-text-muted">{messages.adminUpload.successBody}</p>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-small text-text">
          <input
            type="checkbox"
            checked={keepPrefilled}
            onChange={(e) => setKeepPrefilled(e.target.checked)}
            className="size-5 accent-primary"
          />
          {messages.adminUpload.keepPrefilled}
        </label>
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={resetForAnother}>
            {messages.adminUpload.uploadAnother}
          </Button>
          <Button type="button" variant="secondary" asChild>
            <Link href="/admin/questions">{messages.adminUpload.goToList}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-end gap-3">
        <span className="text-caption text-text-muted" role="status">
          {autosaveState === "saving"
            ? messages.adminUpload.autosaving
            : autosaveState === "saved"
              ? messages.adminUpload.draftSaved
              : ""}
        </span>
      </div>

      {/* Stepper: horizontal on every breakpoint */}
      <ol className="flex flex-row items-start justify-center gap-1 sm:gap-2" aria-label={messages.adminUpload.title}>
        {steps.map((s, i) => (
          <Fragment key={s.n}>
            <li className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => s.n < step && setStep(s.n)}
                aria-current={step === s.n ? "step" : undefined}
                aria-label={s.label}
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full border text-caption font-bold focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                  step > s.n
                    ? "border-success bg-success-soft text-success"
                    : step === s.n
                      ? "border-primary bg-primary text-primary-contrast"
                      : "border-border bg-surface text-text-muted",
                )}
              >
                {step > s.n ? <Check aria-hidden="true" className="size-4" /> : bn.format(s.n)}
              </button>
              <span className="text-caption">{s.label}</span>
            </li>
            {i < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mt-4 h-1 w-6 rounded-full sm:w-10",
                  step > s.n
                    ? "bg-linear-to-r from-success via-primary to-accent"
                    : "bg-border",
                )}
              />
            ) : null}
          </Fragment>
        ))}
      </ol>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] flex-1 min-h-0">
        <div className="min-w-0 flex flex-col">
          {step === 1 ? (
            <Card className="flex flex-col flex-1">
              <CardContent className="flex flex-col gap-3 flex-1">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="upload-course-search" className="sr-only">
                    {messages.adminUpload.courseSearchLabel}
                  </Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
                      />
                      <Input
                        id="upload-course-search"
                        type="search"
                        placeholder={messages.adminUpload.courseSearchPlaceholder}
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    {isSuperAdmin ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setCourseSheetOpen(true)}
                        className="shrink-0"
                      >
                        <Plus aria-hidden="true" />
                        {messages.adminCourses.newCourse}
                      </Button>
                    ) : null}
                  </div>
                </div>
                {courseOptions.length === 0 ? (
                  <p className="text-small text-text-muted">{messages.adminUpload.noCourses}</p>
                ) : (
                  <ul
                    className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
                    role="listbox"
                    aria-label={messages.adminUpload.courseSearchLabel}
                  >
                    {courseOptions.map((course) => {
                      const deptNames = [
                        ...new Map(
                          course.courseOfferings.map((o) => [
                            o.departments.id,
                            o.departments.nameBn,
                          ]),
                        ).values(),
                      ];
                      const active = selectedCourse?.id === course.id;
                      return (
                        <li key={course.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => setSelectedCourse(course)}
                            className={cn(
                              "flex min-h-10 w-full items-center gap-2 rounded-control border px-2 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                              active
                                ? "border-primary bg-primary-soft"
                                : "border-border bg-bg hover:bg-surface",
                            )}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block font-latin text-caption text-text-muted">
                                <span lang="en" className="tabular-nums">{course.code}</span>
                                {deptNames.length > 0 ? ` · ${deptNames.join(" · ")}` : ""}
                              </span>
                              <span className="block truncate text-body font-medium text-text">
                                {course.nameBn ?? course.nameEn ?? "—"}
                              </span>
                            </span>
                            {active ? (
                              <Check aria-hidden="true" className="size-5 text-primary" />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          ) : null}

          {step === 2 ? (
            <Card>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="exam-year">{messages.adminUpload.examYear}</Label>
                  <Select
                    value={examYear}
                    onValueChange={(value) => {
                      setExamYear(value);
                      if (!sessionEdited) setSessionLabel(suggestedSession(Number(value)));
                    }}
                  >
                    <SelectTrigger id="exam-year" className="w-full sm:w-64">
                      <SelectValue placeholder={messages.adminUpload.examYear} />
                    </SelectTrigger>
                    <SelectContent>
                      {examYears.map((year) => (
                        <SelectItem key={year} value={String(year)}>
                          <span lang="en" className="font-latin tabular-nums">
                            {year}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="exam-session">{messages.adminUpload.sessionLabel}</Label>
                  <Input
                    id="exam-session"
                    lang="en"
                    placeholder="2023-24"
                    value={sessionLabel}
                    onChange={(e) => {
                      setSessionLabel(e.target.value);
                      setSessionEdited(true);
                    }}
                    className="font-latin tabular-nums sm:w-64"
                  />
                  <p className="text-caption text-text-muted">{messages.adminUpload.sessionHint}</p>
                </div>
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-small font-medium text-text">
                    {messages.adminUpload.examKind}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        { value: "regular" as ExamKind, label: messages.adminUpload.kindRegular },
                        {
                          value: "improvement" as ExamKind,
                          label: messages.adminUpload.kindImprovement,
                        },
                        { value: "special" as ExamKind, label: messages.adminUpload.kindSpecial },
                      ] as const
                    ).map((option) => (
                      <label
                        key={option.value}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-2 rounded-card border px-3 py-2 text-small font-medium",
                          kind === option.value
                            ? "border-primary bg-primary-soft text-primary"
                            : "border-border bg-bg text-text",
                        )}
                      >
                        <input
                          type="radio"
                          name="exam-kind"
                          value={option.value}
                          checked={kind === option.value}
                          onChange={() => setKind(option.value)}
                          className="size-4 accent-primary"
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <button
                    type="button"
                    onClick={() => setAdvancedOpen((prev) => !prev)}
                    aria-expanded={advancedOpen}
                    className="inline-flex min-h-11 items-center gap-1 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  >
                    {messages.adminUpload.advanced}
                    <ChevronDown
                      aria-hidden="true"
                      className={cn("size-4 transition-transform", advancedOpen && "rotate-180")}
                    />
                  </button>
                  {advancedOpen ? (
                    <div className="mt-2 flex flex-col gap-1">
                      <Label htmlFor="exam-variant">{messages.adminUpload.variant}</Label>
                      <Input
                        id="exam-variant"
                        value={variant}
                        onChange={(e) => setVariant(e.target.value)}
                        className="sm:w-64"
                      />
                      <p className="text-caption text-text-muted">
                        {messages.adminUpload.variantHint}
                      </p>
                    </div>
                  ) : null}
                </div>
                {duplicateIdentity ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-card border border-warning/30 bg-warning-soft px-3 py-2 text-small text-warning"
                  >
                    <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span>
                      {messages.adminUpload.duplicateIdentity}{" "}
                      <Link
                        href={`/admin/questions/${duplicateIdentity.id}`}
                        className="font-medium underline"
                      >
                        {messages.adminUpload.duplicateIdentityLink}
                      </Link>
                    </span>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {step === 3 ? (
            <Card>
              <CardContent className="flex flex-col gap-4">
                {fileError ? (
                  <p role="alert" className="text-small text-danger">
                    {fileError}
                  </p>
                ) : null}
                <FileSlot
                  format="pdf"
                  label={messages.adminUpload.pdfRequiredLabel}
                  required
                  file={files.pdf}
                  checks={checks.pdf}
                  duplicateSlug={duplicateOf.pdf?.slug}
                  uploading={uploading === "pdf"}
                  onPick={(file) => void onPickFile("pdf", file)}
                  onRemove={() => void onRemoveFile("pdf")}
                  onCancel={() => abortRef.current?.abort()}
                />
                <FileSlot
                  format="docx"
                  label={messages.adminUpload.docxOptionalLabel}
                  file={files.docx}
                  checks={checks.docx}
                  duplicateSlug={duplicateOf.docx?.slug}
                  uploading={uploading === "docx"}
                  onPick={(file) => void onPickFile("docx", file)}
                  onRemove={() => void onRemoveFile("docx")}
                  onCancel={() => abortRef.current?.abort()}
                />
                <FileSlot
                  format="md"
                  label={messages.adminUpload.mdOptionalLabel}
                  file={files.md}
                  checks={checks.md}
                  duplicateSlug={duplicateOf.md?.slug}
                  uploading={uploading === "md"}
                  onPick={(file) => void onPickFile("md", file)}
                  onRemove={() => void onRemoveFile("md")}
                  onCancel={() => abortRef.current?.abort()}
                />
              </CardContent>
            </Card>
          ) : null}

          {step === 4 ? (
            <Card>
              <CardContent className="flex flex-col gap-3">
                <p className="text-small text-text-muted">{messages.adminUpload.submitHint}</p>
                <dl className="flex flex-col gap-2 text-small">
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">{messages.adminUpload.stepCourse}</dt>
                    <dd className="font-medium text-text">
                      <span lang="en" className="font-latin tabular-nums">
                        {summaryCourse?.code}
                      </span>{" "}
                      · {summaryCourse?.nameBn ?? ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">{messages.adminUpload.stepExam}</dt>
                    <dd className="font-medium text-text">
                      <span lang="en" className="font-latin tabular-nums">
                        {summaryExam?.examYear ?? examYear}
                      </span>
                      {summaryExam?.sessionLabel
                        ? ` (${summaryExam.sessionLabel})`
                        : sessionLabel
                          ? ` (${sessionLabel})`
                          : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">{messages.adminUpload.stepFiles}</dt>
                    <dd className="font-medium text-text">
                      {Object.values(files).filter(Boolean).length > 0
                        ? Object.values(files)
                            .filter(Boolean)
                            .map((f) => f?.originalName)
                            .join(", ")
                        : "—"}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                  <Button
                    type="button"
                    onClick={() => void onSubmit("submit_for_review")}
                    loading={submitting}
                  >
                    <Send aria-hidden="true" />
                    {messages.adminUpload.submitForReview}
                  </Button>
                  {isSuperAdmin ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void onSubmit("publish")}
                      loading={submitting}
                    >
                      <UploadCloud aria-hidden="true" />
                      {messages.adminUpload.publishNow}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => void onSubmit("keep_draft")}
                    loading={submitting}
                  >
                    <Save aria-hidden="true" />
                    {messages.adminUpload.keepDraft}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside className="hidden lg:block">
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle>{messages.adminUpload.summary}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-small">
              <p>
                <span className="text-text-muted">{messages.adminUpload.stepCourse}: </span>
                {summaryCourse ? (
                  <>
                    <span lang="en" className="font-latin font-medium tabular-nums">
                      {summaryCourse.code}
                    </span>{" "}
                    · {summaryCourse.nameBn ?? ""}
                  </>
                ) : (
                  "—"
                )}
              </p>
              <p>
                <span className="text-text-muted">{messages.adminUpload.stepExam}: </span>
                {examYear ? (
                  <span lang="en" className="font-latin tabular-nums">
                    {examYear}
                  </span>
                ) : (
                  "—"
                )}
                {sessionLabel ? ` (${sessionLabel})` : ""}
              </p>
              <p>
                <span className="text-text-muted">{messages.adminUpload.stepFiles}: </span>
                {files.pdf ? files.pdf.originalName : "—"}
              </p>
              {checks.pdf ? (
                <ul className="flex flex-col gap-1">
                  {checks.pdf.map((check) => (
                    <li
                      key={check.id}
                      className={cn(
                        "flex items-center gap-1",
                        check.ok ? "text-success" : "text-danger",
                      )}
                    >
                      {check.ok ? (
                        <Check aria-hidden="true" className="size-4" />
                      ) : (
                        <X aria-hidden="true" className="size-4" />
                      )}
                      {CHECK_LABEL[check.id]}
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Sticky bottom action bar on small screens */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border bg-bg px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:mx-0 md:border-0 md:bg-transparent md:px-0">
        <Button
          type="button"
          variant="secondary"
          onClick={goBack}
          disabled={step === 1 || submitting}
          className="flex-1 max-md:h-8 max-md:px-3 md:flex-none"
        >
          <ArrowLeft aria-hidden="true" />
          {messages.adminUpload.back}
        </Button>
        {step < 4 ? (
          <Button
            type="button"
            onClick={() => void goNext()}
            loading={submitting}
            disabled={
              (step === 1 && !selectedCourse) ||
              (step === 2 && (duplicateIdentity !== null || !examYear)) ||
              (step === 3 && !files.pdf)
            }
            className="flex-1 max-md:h-8 max-md:px-3 md:flex-none"
          >
            {messages.adminUpload.next}
            <ArrowRight aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      <Sheet open={courseSheetOpen} onOpenChange={setCourseSheetOpen}>
        <SheetContent
          side="right"
          className="max-sm:inset-0 max-sm:h-full max-sm:w-full max-sm:max-w-none"
        >
          <SheetHeader>
            <SheetTitle>{messages.adminUpload.newCourse}</SheetTitle>
            <SheetDescription>{messages.adminCourses.code}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="new-course-code">{messages.adminCourses.code}</Label>
              <Input
                id="new-course-code"
                lang="en"
                value={newCourseForm.code}
                onChange={(e) => setNewCourseForm((p) => ({ ...p, code: e.target.value }))}
                className="font-latin"
                aria-invalid={newCourseDuplicate !== null}
              />
              {newCourseForm.code.trim() ? (
                <p className="text-caption text-text-muted">
                  {messages.adminCourses.normalizedPreview}:{" "}
                  <span lang="en" className="font-latin tabular-nums">
                    {newCourseForm.code.trim()} → {normalizeCourseCode(newCourseForm.code)}
                  </span>
                </p>
              ) : null}
              {newCourseDuplicate ? (
                <p role="alert" className="text-small text-danger">
                  {messages.adminCourses.duplicateCode}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="new-course-bn">{messages.adminCourses.nameBn}</Label>
              <Input
                id="new-course-bn"
                value={newCourseForm.nameBn}
                onChange={(e) => setNewCourseForm((p) => ({ ...p, nameBn: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="new-course-en">{messages.adminCourses.nameEn}</Label>
              <Input
                id="new-course-en"
                lang="en"
                value={newCourseForm.nameEn}
                onChange={(e) => setNewCourseForm((p) => ({ ...p, nameEn: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="new-course-credit">{messages.adminCourses.credit}</Label>
              <Input
                id="new-course-credit"
                type="number"
                step="0.5"
                min="0"
                lang="en"
                value={newCourseForm.credit}
                onChange={(e) => setNewCourseForm((p) => ({ ...p, credit: e.target.value }))}
                className="font-latin tabular-nums"
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCourseSheetOpen(false)}
              disabled={creatingCourse}
            >
              {messages.adminCourses.cancel}
            </Button>
            <Button
              type="button"
              onClick={() => void onCreateCourse()}
              loading={creatingCourse}
              disabled={newCourseDuplicate !== null}
            >
              {messages.adminCourses.createCourse}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FileSlot({
  format,
  label,
  required = false,
  file,
  checks,
  duplicateSlug,
  uploading,
  onPick,
  onRemove,
  onCancel,
}: {
  format: FileFormat;
  label: string;
  required?: boolean;
  file?: AttachedFile;
  checks?: FileCheck[];
  duplicateSlug?: string;
  uploading: boolean;
  onPick: (file: File | null) => void;
  onRemove: () => void;
  onCancel: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const accept =
    format === "pdf" ? "application/pdf,.pdf" : format === "docx" ? ".docx" : ".md,text/markdown";

  return (
    <div className="flex flex-col gap-2">
      <p className="text-small font-medium text-text">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            {" "}
            *
          </span>
        ) : null}
      </p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          onPick(e.dataTransfer.files[0] ?? null);
        }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-panel border border-dashed px-4 py-6 text-center transition-colors",
          dragOver ? "border-primary bg-primary-soft" : "border-border bg-surface",
        )}
      >
        <UploadCloud aria-hidden="true" className="size-8 text-text-muted" />
        <p className="text-small text-text-muted">{messages.adminUpload.dropHint}</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          aria-label={label}
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {messages.adminUpload.chooseFile}
        </Button>
        {uploading ? (
          <span className="inline-flex items-center gap-2 text-small text-text-muted" role="status">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            {messages.adminUpload.uploading}
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-11 items-center text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {messages.adminUpload.cancelUpload}
            </button>
          </span>
        ) : null}
      </div>

      {file ? (
        <div className="flex items-center gap-2 rounded-card border border-border bg-bg px-3 py-2">
          <FileText aria-hidden="true" className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-small font-medium text-text">
              {file.originalName}
            </span>
            <span className="block text-caption text-text-muted">
              {formatBytes(Number(file.sizeBytes))}
            </span>
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={() => inputRef.current?.click()}>
            {messages.adminUpload.replace}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            {messages.adminUpload.remove}
          </Button>
        </div>
      ) : null}

      {checks && checks.length > 0 ? (
        <ul className="flex flex-col gap-1" aria-label={label}>
          {checks.map((check) => (
            <li
              key={check.id}
              className={cn(
                "flex items-center gap-2 text-small",
                check.ok ? "text-success" : "text-danger",
              )}
            >
              {check.ok ? (
                <Check aria-hidden="true" className="size-4 shrink-0" />
              ) : (
                <X aria-hidden="true" className="size-4 shrink-0" />
              )}
              <span>
                {CHECK_LABEL[check.id]}
                {!check.ok && CHECK_MESSAGE[check.code] ? ` — ${CHECK_MESSAGE[check.code]}` : ""}
                {check.id === "duplicate" && duplicateSlug ? (
                  <>
                    {" "}
                    ({messages.adminUpload.duplicateHashWhere}:{" "}
                    <Link href={`/admin/questions`} className="underline">
                      <span lang="en">{duplicateSlug}</span>
                    </Link>
                    )
                  </>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function UploadStepperSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-8 w-56 animate-pulse rounded-control bg-surface-2" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="size-9 animate-pulse rounded-full bg-surface-2" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-card bg-surface-2" />
    </div>
  );
}
