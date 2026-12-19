"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BookOpen, Check, MoreHorizontal, Pencil, Plus, Save, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { deleteJson, getJson, patchJson, postJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { normalizeCourseCode } from "@/lib/course-code";
import { messages } from "@/lib/messages";

const bn = new Intl.NumberFormat("bn-BD");
const PAGE_SIZE = 20;

interface CourseRow {
  id: string;
  code: string;
  codeNormalized: string | null;
  nameBn: string | null;
  nameEn: string | null;
  credit: string | null;
  _count: { questions: number; courseOfferings: number };
  courseOfferings: { departments: { id: string; nameBn: string; slug: string } }[];
}

interface CourseListResult {
  rows: CourseRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface Program {
  id: string;
  slug: string;
  level: string;
  nameBn: string;
  nameEn: string;
}

interface DepartmentOption {
  id: string;
  nameBn: string;
  slug: string;
}

interface OfferingRow {
  id: string;
  departmentId: string;
  programId: string;
  academicYear: number;
  semester: number | null;
  syllabusSession: string | null;
  courseType: "core" | "optional";
  departments: { id: string; nameBn: string; slug: string };
  programs: { id: string; slug: string; level: string; nameBn: string };
}

function uniqueDepartments(row: CourseRow): DepartmentOption[] {
  const seen = new Map<string, DepartmentOption>();
  for (const offering of row.courseOfferings) {
    if (!seen.has(offering.departments.id)) {
      seen.set(offering.departments.id, offering.departments);
    }
  }
  return [...seen.values()];
}

export function CoursesAdmin({
  readOnly,
  mode = "list",
  courseId,
}: {
  readOnly: boolean;
  mode?: "list" | "page";
  courseId?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const search = searchParams.get("search") ?? "";
  const departmentId = searchParams.get("departmentId") ?? "";
  const programId = searchParams.get("programId") ?? "";
  const academicYear = searchParams.get("academicYear") ?? "";
  const noOfferings = searchParams.get("noOfferings") === "1";
  const editId = mode === "page" ? (courseId ?? null) : searchParams.get("edit");
  const isNew = mode === "page" ? !courseId : searchParams.get("new") === "1";

  const [rows, setRows] = useState<CourseRow[]>([]);
  const [total, setTotal] = useState(0);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(search);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [editing, setEditing] = useState<CourseRow | null>(null);
  const [form, setForm] = useState({ code: "", nameBn: "", nameEn: "", credit: "" });
  const [duplicate, setDuplicate] = useState<{ id: string; code: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [offerings, setOfferings] = useState<OfferingRow[]>([]);
  const [offeringForm, setOfferingForm] = useState({
    departmentId: "",
    programId: "",
    academicYear: "1",
    semester: "",
    syllabusSession: "",
    courseType: "core" as "core" | "optional",
    allDepartments: false,
  });
  const [editingOfferingId, setEditingOfferingId] = useState<string | null>(null);
  const [offeringBusy, setOfferingBusy] = useState(false);
  const [offeringError, setOfferingError] = useState<string | null>(null);
  const [confirmDeleteCourse, setConfirmDeleteCourse] = useState<CourseRow | null>(null);
  const [confirmDeleteOffering, setConfirmDeleteOffering] = useState<OfferingRow | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const buildHref = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(nextPage));
      return `${pathname}?${params.toString()}`;
    },
    [pathname, searchParams],
  );

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (mode === "list") {
      const params = new URLSearchParams({
        search,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (departmentId) params.set("departmentId", departmentId);
      if (programId) params.set("programId", programId);
      if (academicYear) params.set("academicYear", academicYear);
      if (noOfferings) params.set("noOfferings", "1");

      const [listResult, programResult, departmentResult] = await Promise.all([
        getJson<CourseListResult>(`/api/v1/admin/courses?${params.toString()}`),
        getJson<Program[]>("/api/v1/admin/programs"),
        getJson<DepartmentOption[]>("/api/v1/admin/active-departments"),
      ]);
      setLoading(false);
      if (!listResult.ok || !listResult.data) {
        setError(listResult.error?.message ?? messages.errors.internal);
        return;
      }
      setRows(listResult.data.rows);
      setTotal(listResult.data.total);
      if (programResult.ok && programResult.data) setPrograms(programResult.data);
      if (departmentResult.ok && departmentResult.data) setDepartments(departmentResult.data);
    } else {
      const [programResult, departmentResult] = await Promise.all([
        getJson<Program[]>("/api/v1/admin/programs"),
        getJson<DepartmentOption[]>("/api/v1/admin/active-departments"),
      ]);
      setLoading(false);
      if (programResult.ok && programResult.data) setPrograms(programResult.data);
      if (departmentResult.ok && departmentResult.data) setDepartments(departmentResult.data);
    }
  }, [mode, search, page, departmentId, programId, academicYear, noOfferings]);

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
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      setSearchInput(search);
    })();
    return () => {
      cancelled = true;
    };
  }, [search]);

  useEffect(() => {
    if (!sheetOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const normalizedPreview = useMemo(() => normalizeCourseCode(form.code), [form.code]);

  useEffect(() => {
    if (readOnly || !sheetOpen) return;
    const code = form.code.trim();
    if (code.length < 2) {
      let cancelledShort = false;
      void (async () => {
        if (cancelledShort) return;
        setDuplicate(null);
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
        if (cancelled) return;
        if (result.ok && result.data) {
          const isSelf = editing !== null && String(result.data.id) === String(editing.id);
          setDuplicate(isSelf ? null : result.data);
        } else {
          setDuplicate(null);
        }
      });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [form.code, sheetOpen, editing, readOnly]);


  const onSaveCourse = async (): Promise<void> => {
    if (duplicate) {
      setFormError(messages.adminCourses.duplicateCode);
      return;
    }
    setSaving(true);
    setFormError(null);
    const payload = {
      code: form.code.trim(),
      nameBn: form.nameBn.trim() || null,
      nameEn: form.nameEn.trim() || null,
      credit: form.credit.trim() ? Number(form.credit) : null,
    };
    const result = editing
      ? await patchJson<CourseRow>(`/api/v1/admin/courses/${editing.id}`, payload)
      : await postJson<CourseRow>("/api/v1/admin/courses", payload);
    setSaving(false);
    if (!result.ok) {
      const details = result.error?.details as
        { existingCourseId?: string; existingCode?: string } | undefined;
      if (details?.existingCourseId && details.existingCode) {
        setDuplicate({ id: details.existingCourseId, code: details.existingCode });
      }
      setFormError(result.error?.message ?? messages.errors.internal);
      return;
    }
    const wasCreating = editing === null;
    toast.success(wasCreating ? messages.adminCourses.created : messages.adminCourses.updated);
    if (result.data) {
      setEditing(result.data);
      await refreshOfferings(result.data.id);
      setStep(2);
      if (wasCreating && mode === "page") {
        // The detail route is a different page, so it remounts. Carry the step
        // in the URL; otherwise the edit effect would drop the user back on step 1.
        router.replace(`/admin/courses/${result.data.id}?step=2`);
      }
    } else {
      await load();
    }
  };

  const refreshOfferings = async (courseId: string): Promise<void> => {
    const result = await getJson<OfferingRow[]>(`/api/v1/admin/courses/${courseId}/offerings`);
    if (result.ok && result.data) {
      setOfferings(result.data);
    }
  };

  // Routing-based open: ?new=1 or ?edit=<id>
  useEffect(() => {
    if (readOnly || !isNew || sheetOpen) return;
    setEditing(null);
    setForm({ code: "", nameBn: "", nameEn: "", credit: "" });
    setDuplicate(null);
    setFormError(null);
    setOfferings([]);
    setEditingOfferingId(null);
    setStep(1);
    setSheetOpen(true);
  }, [isNew, readOnly]);

  useEffect(() => {
    if (readOnly || !editId || sheetOpen) return;
    let cancelled = false;
    void (async () => {
      const result = await getJson<CourseRow>(`/api/v1/admin/courses/${editId}`);
      if (cancelled || !result.ok || !result.data) return;
      setEditing(result.data);
      setForm({
        code: result.data.code,
        nameBn: result.data.nameBn ?? "",
        nameEn: result.data.nameEn ?? "",
        credit: result.data.credit != null ? String(result.data.credit) : "",
      });
      setDuplicate(null);
      setFormError(null);
      // Coming from "new" after a successful save: open straight on offerings.
      setStep(searchParams.get("step") === "2" ? 2 : 1);
      setSheetOpen(true);
      await refreshOfferings(result.data.id);
    })();
    return () => {
      cancelled = true;
    };
  }, [editId, readOnly, searchParams]);

  const onSaveOffering = async (): Promise<void> => {
    if (!editing) return;
    setOfferingError(null);

    if (!offeringForm.programId || (!offeringForm.allDepartments && !offeringForm.departmentId)) {
      setOfferingError(messages.errors.invalidInput);
      return;
    }
    setOfferingBusy(true);

    const base = {
      programId: offeringForm.programId,
      academicYear: Number(offeringForm.academicYear),
      semester: offeringForm.semester ? Number(offeringForm.semester) : null,
      syllabusSession: offeringForm.syllabusSession.trim() || null,
      courseType: offeringForm.courseType,
    };

    let result;
    if (editingOfferingId) {
      result = await patchJson(`/api/v1/admin/offerings/${editingOfferingId}`, {
        departmentId: offeringForm.departmentId,
        ...base,
      });
    } else if (offeringForm.allDepartments) {
      result = await postJson(
        `/api/v1/admin/courses/${editing.id}/offerings/all-departments`,
        base,
      );
    } else {
      result = await postJson(`/api/v1/admin/courses/${editing.id}/offerings`, {
        departmentId: offeringForm.departmentId,
        ...base,
      });
    }
    setOfferingBusy(false);
    if (!result.ok) {
      setOfferingError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(
      offeringForm.allDepartments && !editingOfferingId
        ? messages.adminOfferings.createdAll
        : editingOfferingId
          ? messages.adminOfferings.updated
          : messages.adminOfferings.created,
    );
    setEditingOfferingId(null);
    setOfferingForm({
      departmentId: "",
      programId: "",
      academicYear: "1",
      semester: "",
      syllabusSession: "",
      courseType: "core",
      allDepartments: false,
    });
    await refreshOfferings(editing.id);
    if (mode === "list") await load();
  };

  const startEditOffering = (offering: OfferingRow): void => {
    setEditingOfferingId(offering.id);
    setOfferingForm({
      departmentId: offering.departmentId,
      programId: offering.programId,
      academicYear: String(offering.academicYear),
      semester: offering.semester ? String(offering.semester) : "",
      syllabusSession: offering.syllabusSession ?? "",
      courseType: offering.courseType ?? "core",
      allDepartments: false,
    });
    setOfferingError(null);
  };

  const onConfirmDeleteOffering = async (): Promise<void> => {
    if (!confirmDeleteOffering || !editing) return;
    setConfirmBusy(true);
    const result = await deleteJson(`/api/v1/admin/offerings/${confirmDeleteOffering.id}`);
    setConfirmBusy(false);
    if (!result.ok) {
      setConfirmDeleteOffering(null);
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminOfferings.removed);
    setConfirmDeleteOffering(null);
    if (editingOfferingId === confirmDeleteOffering.id) {
      setEditingOfferingId(null);
      setOfferingForm({
        departmentId: "",
        programId: "",
        academicYear: "1",
        semester: "",
        syllabusSession: "",
        courseType: "core",
        allDepartments: false,
      });
    }
    await refreshOfferings(editing.id);
    if (mode === "list") await load();
  };

  const onConfirmDeleteCourse = async (): Promise<void> => {
    if (!confirmDeleteCourse) return;
    setConfirmBusy(true);
    const result = await deleteJson(`/api/v1/admin/courses/${confirmDeleteCourse.id}`);
    setConfirmBusy(false);
    if (!result.ok) {
      setConfirmDeleteCourse(null);
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminCourses.deleted);
    setConfirmDeleteCourse(null);
    if (sheetOpen && editing?.id === confirmDeleteCourse.id) {
      setSheetOpen(false);
    }
    if (mode === "page") {
      router.push("/admin/courses");
    } else {
      await load();
    }
  };

  const yearLabel = (year: number): string =>
    [
      messages.adminOfferings.year1,
      messages.adminOfferings.year2,
      messages.adminOfferings.year3,
      messages.adminOfferings.year4,
    ][year - 1] ?? String(year);

  const editorInner = (
    <>
      <Tabs
        value={step === 1 ? "info" : "offerings"}
        onValueChange={(value) => {
          if (value === "offerings" && !editing) return;
          setStep(value === "info" ? 1 : 2);
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <ol
          className="mb-3 flex items-start justify-center gap-1 sm:gap-2"
          aria-label={messages.adminCourses.tabInfo}
        >
          {[
            { n: 1 as const, label: messages.adminCourses.tabInfo },
            { n: 2 as const, label: messages.adminCourses.tabOfferings },
          ].map((s, i) => (
            <Fragment key={s.n}>
              <li className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (s.n === 2 && !editing) return;
                    setStep(s.n);
                  }}
                  aria-current={step === s.n ? "step" : undefined}
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full border text-caption font-bold focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                    step > s.n
                      ? "border-success bg-success-soft text-success"
                      : step === s.n
                        ? "border-primary bg-primary text-primary-contrast"
                        : "border-border bg-surface text-text-muted",
                  )}
                >
                  {step > s.n ? <Check aria-hidden="true" className="size-4" /> : s.n}
                </button>
                <span className="text-caption">{s.label}</span>
              </li>
              {i === 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-4 h-1 w-8 rounded-full sm:w-12",
                    step > 1 ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
            </Fragment>
          ))}
        </ol>

        <TabsContent
          value="info"
          className="flex flex-col gap-3 overflow-y-auto px-0 pt-1 pb-2"
        >
          {formError ? (
            <p role="alert" className="text-small text-danger">
              {formError}
            </p>
          ) : null}
          {readOnly ? (
            <p className="text-small text-text-muted">{messages.adminCourses.readOnlyHint}</p>
          ) : null}
          <Card>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="course-code">{messages.adminCourses.code}</Label>
                <Input
                  id="course-code"
                  lang="en"
                  value={form.code}
                  onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                  className="font-latin"
                  aria-invalid={duplicate !== null}
                  disabled={readOnly}
                />
            {form.code.trim() ? (
              <p className="text-caption text-text-muted">
                {messages.adminCourses.normalizedPreview}:{" "}
                <span lang="en" className="font-latin tabular-nums">
                  {form.code.trim()} → {normalizedPreview}
                </span>
              </p>
            ) : null}
            {duplicate ? (
              <p role="alert" className="text-small text-danger">
                {messages.adminCourses.duplicateCode}{" "}
                <Link
                  href={`/admin/courses?search=${encodeURIComponent(duplicate.code)}`}
                  className="font-medium underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  onClick={() => setSheetOpen(false)}
                >
                  {messages.adminCourses.duplicateCodeLink}
                </Link>
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="course-name-bn">{messages.adminCourses.nameBn}</Label>
            <Input
              id="course-name-bn"
              value={form.nameBn}
              onChange={(e) => setForm((p) => ({ ...p, nameBn: e.target.value }))}
              disabled={readOnly}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="course-name-en">{messages.adminCourses.nameEn}</Label>
            <Input
              id="course-name-en"
              lang="en"
              value={form.nameEn}
              onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
              disabled={readOnly}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="course-credit">{messages.adminCourses.credit}</Label>
            <Input
              id="course-credit"
              type="number"
              step="0.5"
              min="0"
              inputMode="decimal"
              lang="en"
              value={form.credit}
              onChange={(e) => setForm((p) => ({ ...p, credit: e.target.value }))}
              className="font-latin tabular-nums"
              disabled={readOnly}
            />
          </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent
          value="offerings"
          className="flex flex-col gap-3 overflow-y-auto px-0 pt-1 pb-2"
        >
          {offeringError ? (
            <p role="alert" className="text-small text-danger">
              {offeringError}
            </p>
          ) : null}

          {offerings.length === 0 ? (
            <EmptyState
              icon={<BookOpen aria-hidden="true" />}
              title={messages.adminOfferings.emptyTitle}
              description={messages.adminOfferings.emptyHint}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {offerings.map((offering) => (
                <li
                  key={offering.id}
                  className="flex items-center gap-2 rounded-card border border-border bg-surface px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-small font-medium text-text">
                      {offering.departments.nameBn}
                    </p>
                    <p className="truncate text-caption text-text-muted">
                      {offering.programs.nameBn} · {yearLabel(offering.academicYear)}
                      {offering.semester
                        ? ` · ${offering.semester === 1 ? messages.adminOfferings.semester1 : messages.adminOfferings.semester2}`
                        : ""}
                      {offering.syllabusSession ? (
                        <>
                          {" · "}
                          <span lang="en" className="font-latin tabular-nums">
                            {offering.syllabusSession}
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  {!readOnly ? (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditOffering(offering)}
                      >
                        {messages.adminOfferings.edit}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteOffering(offering)}
                      >
                        {messages.adminOfferings.remove}
                      </Button>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-3 rounded-card border border-border p-3">
            <p className="text-small font-semibold text-text">
              {editingOfferingId ? messages.adminOfferings.edit : messages.adminOfferings.add}
            </p>
            <div className="flex flex-col gap-1">
              <Label htmlFor="offering-department">
                {messages.adminOfferings.department}
              </Label>
              <Select
                value={offeringForm.departmentId || "none"}
                onValueChange={(value) =>
                  setOfferingForm((p) => ({
                    ...p,
                    departmentId: value === "none" ? "" : value,
                  }))
                }
                disabled={readOnly || (offeringForm.allDepartments && !editingOfferingId)}
              >
                <SelectTrigger id="offering-department" className="w-full">
                  <SelectValue placeholder={messages.adminOfferings.department} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{messages.adminOfferings.department}</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={String(dept.id)}>
                      {dept.nameBn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-small text-text">
              <Checkbox
                checked={offeringForm.allDepartments}
                onCheckedChange={(checked) =>
                  setOfferingForm((p) => ({ ...p, allDepartments: checked === true }))
                }
                disabled={readOnly || editingOfferingId !== null}
                aria-label={messages.adminOfferings.allDepartments}
              />
              <span>
                {messages.adminOfferings.allDepartments}
                <span className="block text-caption text-text-muted">
                  {messages.adminOfferings.allDepartmentsHint}
                </span>
              </span>
            </label>
            <div className="flex flex-col gap-1">
              <Label htmlFor="offering-program">{messages.adminOfferings.program}</Label>
              <Select
                value={offeringForm.programId || "none"}
                onValueChange={(value) =>
                  setOfferingForm((p) => ({ ...p, programId: value === "none" ? "" : value }))
                }
                disabled={readOnly}
              >
                <SelectTrigger id="offering-program" className="w-full">
                  <SelectValue placeholder={messages.adminOfferings.program} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{messages.adminOfferings.program}</SelectItem>
                  {programs.map((program) => (
                    <SelectItem key={program.id} value={String(program.id)}>
                      {program.nameBn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="offering-year">{messages.adminOfferings.academicYear}</Label>
                <Select
                  value={offeringForm.academicYear}
                  onValueChange={(value) =>
                    setOfferingForm((p) => ({ ...p, academicYear: value }))
                  }
                  disabled={readOnly}
                >
                  <SelectTrigger id="offering-year" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {yearLabel(year)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="offering-semester">{messages.adminOfferings.semester}</Label>
                <Select
                  value={offeringForm.semester || "none"}
                  onValueChange={(value) =>
                    setOfferingForm((p) => ({
                      ...p,
                      semester: value === "none" ? "" : value,
                    }))
                  }
                  disabled={readOnly}
                >
                  <SelectTrigger id="offering-semester" className="w-full">
                    <SelectValue placeholder={messages.adminOfferings.noSemester} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{messages.adminOfferings.noSemester}</SelectItem>
                    <SelectItem value="1">{messages.adminOfferings.semester1}</SelectItem>
                    <SelectItem value="2">{messages.adminOfferings.semester2}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="offering-session">
                {messages.adminOfferings.syllabusSession}
              </Label>
              <Input
                id="offering-session"
                lang="en"
                placeholder="2023-24"
                value={offeringForm.syllabusSession}
                onChange={(e) =>
                  setOfferingForm((p) => ({ ...p, syllabusSession: e.target.value }))
                }
                className="font-latin tabular-nums"
                disabled={readOnly}
              />
              <p className="text-caption text-text-muted">
                {messages.adminOfferings.syllabusHint}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="offering-course-type">
                {messages.adminOfferings.courseType}
              </Label>
              <Select
                value={offeringForm.courseType}
                onValueChange={(value) =>
                  setOfferingForm((p) => ({ ...p, courseType: value as "core" | "optional" }))
                }
                disabled={readOnly}
              >
                <SelectTrigger id="offering-course-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="core">
                    {messages.adminOfferings.courseTypeCore}
                  </SelectItem>
                  <SelectItem value="optional">
                    {messages.adminOfferings.courseTypeOptional}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editingOfferingId ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEditingOfferingId(null);
                  setOfferingForm({
                    departmentId: "",
                    programId: "",
                    academicYear: "1",
                    semester: "",
                    syllabusSession: "",
                    courseType: "core",
                    allDepartments: false,
                  });
                  setOfferingError(null);
                }}
              >
                {messages.adminOfferings.cancel}
              </Button>
            ) : null}
          </div>
        </TabsContent>

      </Tabs>

      <SheetFooter className="mt-auto flex flex-col gap-2 p-2">
        {step === 2 ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setStep(1)}
            disabled={offeringBusy}
          >
            <ArrowLeft aria-hidden="true" />
            {messages.adminCourses.tabInfo}
          </Button>
        ) : null}
        {!readOnly ? (
          step === 1 ? (
            <Button
              type="button"
              onClick={() => void onSaveCourse()}
              loading={saving}
              disabled={duplicate !== null}
            >
              <Save aria-hidden="true" />
              {messages.adminCourses.saveAndContinue}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => void onSaveOffering()}
              loading={offeringBusy}
              disabled={!editing}
            >
              <Plus aria-hidden="true" />
              {editingOfferingId
                ? messages.adminOfferings.save
                : messages.adminOfferings.add}
            </Button>
          )
        ) : null}
      </SheetFooter>
    </>
  );

  if (mode === "page") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/courses")}
            aria-label="পিছনে"
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <h2 className="text-h2 font-bold text-text">
            {isNew
              ? messages.adminCourses.createCourse
              : editing
                ? messages.adminCourses.editCourse
                : messages.adminCourses.title}
          </h2>
        </div>
        {loading ? (
          <CoursesSkeleton />
        ) : (
          <div className="rounded-card border border-border bg-bg p-4 shadow-1 sm:p-6">
            <div className="flex flex-col gap-4">{editorInner}</div>
          </div>
        )}
        <ConfirmDialog
          open={confirmDeleteCourse !== null}
          onOpenChange={(open) => !open && setConfirmDeleteCourse(null)}
          title={messages.adminCourses.deleteTitle}
          description={
            confirmDeleteCourse && confirmDeleteCourse._count.questions > 0
              ? messages.adminCourses.hasQuestions
              : messages.adminCourses.deleteBody
          }
          confirmLabel={messages.adminCourses.delete}
          loading={confirmBusy}
          onConfirm={() => void onConfirmDeleteCourse()}
        />
        <ConfirmDialog
          open={confirmDeleteOffering !== null}
          onOpenChange={(open) => !open && setConfirmDeleteOffering(null)}
          title={messages.adminOfferings.removeTitle}
          description={messages.adminOfferings.removeBody}
          confirmLabel={messages.adminOfferings.remove}
          loading={confirmBusy}
          onConfirm={() => void onConfirmDeleteOffering()}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            updateParams({ search: searchInput.trim() });
          }}
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
          />
          <Input
            type="search"
            aria-label={messages.adminCourses.searchPlaceholder}
            placeholder={messages.adminCourses.searchPlaceholder}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="pl-9"
          />
        </form>
        {!readOnly ? (
          <Button type="button" onClick={() => router.push("/admin/courses/new")}>
            <Plus aria-hidden="true" />
            {messages.adminCourses.newCourse}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={departmentId || "all"}
          onValueChange={(value) => updateParams({ departmentId: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminCourses.filterDepartment} className="w-44">
            <SelectValue placeholder={messages.adminCourses.allDepartments} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminCourses.allDepartments}</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={String(dept.id)}>
                {dept.nameBn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={programId || "all"}
          onValueChange={(value) => updateParams({ programId: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminCourses.filterProgram} className="w-44">
            <SelectValue placeholder={messages.adminCourses.allPrograms} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminCourses.allPrograms}</SelectItem>
            {programs.map((program) => (
              <SelectItem key={program.id} value={String(program.id)}>
                {program.nameBn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={academicYear || "all"}
          onValueChange={(value) => updateParams({ academicYear: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminCourses.filterYear} className="w-36">
            <SelectValue placeholder={messages.adminCourses.allYears} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminCourses.allYears}</SelectItem>
            {[1, 2, 3, 4].map((year) => (
              <SelectItem key={year} value={String(year)}>
                {yearLabel(year)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-small text-text">
          <Checkbox
            checked={noOfferings}
            onCheckedChange={(checked) => updateParams({ noOfferings: checked ? "1" : "" })}
            aria-label={messages.adminCourses.filterNoOfferings}
          />
          {messages.adminCourses.filterNoOfferings}
        </label>
        {search || departmentId || programId || academicYear || noOfferings ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              router.push(pathname);
            }}
            className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {messages.adminCourses.clearFilters}
          </button>
        ) : null}
      </div>

      {readOnly ? (
        <p className="text-small text-text-muted">{messages.adminCourses.readOnlyHint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="flex flex-col gap-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<BookOpen aria-hidden="true" />}
          title={
            search || departmentId || programId || academicYear || noOfferings
              ? messages.adminCourses.searchEmptyTitle
              : messages.adminCourses.emptyTitle
          }
          description={
            search || departmentId || programId || academicYear || noOfferings
              ? messages.adminCourses.searchEmptyHint
              : messages.adminCourses.emptyHint
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminCourses.code}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminCourses.nameBn}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminCourses.credit}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminCourses.departments}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminCourses.questions}
                  </th>
                  {!readOnly ? (
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">{messages.adminCourses.actions}</span>
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const depts = uniqueDepartments(row);
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-border last:border-b-0 hover:bg-surface"
                    >
                      <td className="px-4 py-3">
                        <span lang="en" className="font-latin font-medium tabular-nums">
                          {row.code}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-text">{row.nameBn ?? "—"}</span>
                        <span className="block text-caption text-text-muted" lang="en">
                          {row.nameEn ?? ""}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.credit ? bn.format(Number(row.credit)) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex flex-wrap gap-1">
                          {depts.slice(0, 3).map((dept) => (
                            <Badge key={dept.id} variant="neutral">
                              {dept.nameBn}
                            </Badge>
                          ))}
                          {depts.length > 3 ? (
                            <Badge variant="primary">+{bn.format(depts.length - 3)}</Badge>
                          ) : null}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">{bn.format(row._count.questions)}</td>
                      {!readOnly ? (
                        <td className="px-4 py-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label={messages.adminCourses.actions}
                                className="inline-flex size-11 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                              >
                                <MoreHorizontal aria-hidden="true" className="size-5" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => router.push(`/admin/courses/${row.id}`)}>
                                <Pencil aria-hidden="true" className="size-4" />
                                {messages.adminCourses.edit}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => setConfirmDeleteCourse(row)}
                              >
                                <Trash2 aria-hidden="true" className="size-4" />
                                {messages.adminCourses.delete}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((row) => {
              const depts = uniqueDepartments(row);
              return (
                <li key={row.id}>
                  <Card className="py-0">
                    <CardContent className="flex items-start gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-text">
                          <span lang="en" className="font-latin tabular-nums">
                            {row.code}
                          </span>{" "}
                          · {row.nameBn ?? "—"}
                        </p>
                        <p className="truncate text-caption text-text-muted" lang="en">
                          {row.nameEn ?? ""}
                        </p>
                        <p className="mt-1 flex flex-wrap gap-1">
                          {depts.slice(0, 3).map((dept) => (
                            <Badge key={dept.id} variant="neutral">
                              {dept.nameBn}
                            </Badge>
                          ))}
                          {depts.length > 3 ? (
                            <Badge variant="primary">+{bn.format(depts.length - 3)}</Badge>
                          ) : null}
                        </p>
                        <p className="mt-1 text-caption text-text-muted">
                          {messages.adminCourses.questions}: {bn.format(row._count.questions)}
                        </p>
                      </div>
                      {!readOnly ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={messages.adminCourses.actions}
                              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                            >
                              <MoreHorizontal aria-hidden="true" className="size-5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => router.push(`/admin/courses/${row.id}`)}>
                              <Pencil aria-hidden="true" className="size-4" />
                              {messages.adminCourses.edit}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setConfirmDeleteCourse(row)}
                            >
                              <Trash2 aria-hidden="true" className="size-4" />
                              {messages.adminCourses.delete}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}

      {!readOnly ? (
        <Sheet
          open={sheetOpen}
          onOpenChange={(open) => {
            setSheetOpen(open);
            if (!open) {
              const params = new URLSearchParams(searchParams.toString());
              params.delete("edit");
              params.delete("new");
              router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`);
            }
          }}
        >
          <SheetContent
            side="right"
            className="max-sm:inset-0 max-sm:h-full max-sm:w-full max-sm:max-w-none"
          >
            <SheetHeader>
              <SheetTitle>
                {editing ? messages.adminCourses.editCourse : messages.adminCourses.createCourse}
              </SheetTitle>
            </SheetHeader>
            {editorInner}
          </SheetContent>
        </Sheet>
      ) : null}

      <ConfirmDialog
        open={confirmDeleteCourse !== null}
        onOpenChange={(open) => !open && setConfirmDeleteCourse(null)}
        title={messages.adminCourses.deleteTitle}
        description={
          confirmDeleteCourse && confirmDeleteCourse._count.questions > 0
            ? messages.adminCourses.hasQuestions
            : messages.adminCourses.deleteBody
        }
        confirmLabel={messages.adminCourses.delete}
        loading={confirmBusy}
        onConfirm={() => void onConfirmDeleteCourse()}
      />
      <ConfirmDialog
        open={confirmDeleteOffering !== null}
        onOpenChange={(open) => !open && setConfirmDeleteOffering(null)}
        title={messages.adminOfferings.removeTitle}
        description={messages.adminOfferings.removeBody}
        confirmLabel={messages.adminOfferings.remove}
        loading={confirmBusy}
        onConfirm={() => void onConfirmDeleteOffering()}
      />
    </div>
  );
}

export function CoursesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="flex gap-3">
        <div className="h-12 flex-1 animate-pulse rounded-control bg-surface-2" />
        <div className="h-12 w-40 animate-pulse rounded-control bg-surface-2" />
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="h-11 w-44 animate-pulse rounded-control bg-surface-2" />
        <div className="h-11 w-44 animate-pulse rounded-control bg-surface-2" />
        <div className="h-11 w-36 animate-pulse rounded-control bg-surface-2" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
