"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookOpen, ChevronDown, Plus, Save, Search } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { deleteJson, getJson, patchJson, postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const bn = new Intl.NumberFormat("bn-BD");
const PAGE_SIZE = 25;

interface Program {
  id: string;
  slug: string;
  level: string;
  nameBn: string;
  nameEn: string;
}

interface Faculty {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
}

interface DepartmentColumn {
  id: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  code: string;
  sortOrder: number;
  isActive: boolean;
  facultyId: string | null;
  faculties: { id: string; nameBn: string; sortOrder: number } | null;
}

interface MatrixOffering {
  id: string;
  departmentId: string;
  programId: string;
  academicYear: number;
  semester: number | null;
  syllabusSession: string | null;
  courseType: "core" | "optional";
  programs: { id: string; slug: string; level: string; nameBn: string };
}

interface MatrixCourse {
  id: string;
  code: string;
  nameBn: string | null;
  nameEn: string | null;
  courseOfferings: MatrixOffering[];
}

interface MatrixResult {
  rows: MatrixCourse[];
  total: number;
  page: number;
  pageSize: number;
  departments: DepartmentColumn[];
}

interface OfferingFormState {
  programId: string;
  academicYear: string;
  semester: string;
  syllabusSession: string;
  courseType: "core" | "optional";
}

const emptyOfferingForm: OfferingFormState = {
  programId: "",
  academicYear: "1",
  semester: "",
  syllabusSession: "",
  courseType: "core",
};

function yearLabel(year: number): string {
  return (
    [
      messages.adminOfferings.year1,
      messages.adminOfferings.year2,
      messages.adminOfferings.year3,
      messages.adminOfferings.year4,
    ][year - 1] ?? String(year)
  );
}

function semesterLabel(semester: number | null): string {
  if (semester === 1) return messages.adminOfferings.semester1;
  if (semester === 2) return messages.adminOfferings.semester2;
  return "";
}

export function OfferingsAdmin() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const facultyId = searchParams.get("facultyId") ?? "";
  const programId = searchParams.get("programId") ?? "";
  const academicYear = searchParams.get("academicYear") ?? "";
  const search = searchParams.get("search") ?? "";

  const [rows, setRows] = useState<MatrixCourse[]>([]);
  const [total, setTotal] = useState(0);
  const [departments, setDepartments] = useState<DepartmentColumn[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(search);

  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
  const [selectedDepartments, setSelectedDepartments] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState<OfferingFormState>(emptyOfferingForm);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const [cellKey, setCellKey] = useState<string | null>(null);
  const [cellForm, setCellForm] = useState<OfferingFormState>(emptyOfferingForm);
  const [cellBusy, setCellBusy] = useState(false);
  const [cellError, setCellError] = useState<string | null>(null);
  const [editingOffering, setEditingOffering] = useState<MatrixOffering | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<MatrixOffering | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [openAccordion, setOpenAccordion] = useState<Set<string>>(new Set());
  const [accordionForms, setAccordionForms] = useState<Record<string, OfferingFormState>>({});
  const [accordionDepartmentIds, setAccordionDepartmentIds] = useState<Record<string, string>>({});
  const [accordionBusy, setAccordionBusy] = useState(false);
  const [accordionError, setAccordionError] = useState<string | null>(null);

  const getAccordionForm = (courseId: string): OfferingFormState =>
    accordionForms[courseId] ?? emptyOfferingForm;

  const setAccordionFormFor = (
    courseId: string,
    updater: (prev: OfferingFormState) => OfferingFormState,
  ): void => {
    setAccordionForms((prev) => ({
      ...prev,
      [courseId]: updater(prev[courseId] ?? emptyOfferingForm),
    }));
  };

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
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
    });
    if (facultyId) params.set("facultyId", facultyId);
    if (programId) params.set("programId", programId);
    if (academicYear) params.set("academicYear", academicYear);

    const [matrixResult, programResult, facultyResult] = await Promise.all([
      getJson<MatrixResult>(`/api/v1/admin/offerings?${params.toString()}`),
      getJson<Program[]>("/api/v1/admin/programs"),
      getJson<Faculty[]>("/api/v1/admin/faculties"),
    ]);
    setLoading(false);
    if (!matrixResult.ok || !matrixResult.data) {
      setError(matrixResult.error?.message ?? messages.errors.internal);
      return;
    }
    setRows(matrixResult.data.rows);
    setTotal(matrixResult.data.total);
    setDepartments(matrixResult.data.departments);
    if (programResult.ok && programResult.data) setPrograms(programResult.data);
    if (facultyResult.ok && facultyResult.data) setFaculties(facultyResult.data);
  }, [page, facultyId, programId, academicYear]);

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

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(facultyId || programId || academicYear || search);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (row) =>
        row.code.toLowerCase().includes(term) ||
        (row.nameBn ?? "").toLowerCase().includes(term) ||
        (row.nameEn ?? "").toLowerCase().includes(term),
    );
  }, [rows, search]);

  const offeringsByCell = useMemo(() => {
    const map = new Map<string, MatrixOffering[]>();
    for (const course of rows) {
      for (const offering of course.courseOfferings) {
        const key = `${course.id}:${offering.departmentId}`;
        const list = map.get(key) ?? [];
        list.push(offering);
        map.set(key, list);
      }
    }
    return map;
  }, [rows]);

  const toggleCourse = (id: string): void => {
    setSelectedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDepartment = (id: string): void => {
    setSelectedDepartments((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCell = (courseId: string, departmentId: string): void => {
    setCellKey(`${courseId}:${departmentId}`);
    setCellForm(emptyOfferingForm);
    setCellError(null);
    setEditingOffering(null);
  };

  const startEditCellOffering = (offering: MatrixOffering): void => {
    setEditingOffering(offering);
    setCellForm({
      programId: offering.programId,
      academicYear: String(offering.academicYear),
      semester: offering.semester ? String(offering.semester) : "",
      syllabusSession: offering.syllabusSession ?? "",
      courseType: offering.courseType ?? "core",
    });
    setCellError(null);
  };

  const offeringPayload = (form: OfferingFormState) => ({
    programId: form.programId,
    academicYear: Number(form.academicYear),
    semester: form.semester ? Number(form.semester) : null,
    syllabusSession: form.syllabusSession.trim() || null,
    courseType: form.courseType,
  });

  const onSaveCell = async (courseId: string, departmentId: string): Promise<void> => {
    if (!cellForm.programId) {
      setCellError(messages.errors.invalidInput);
      return;
    }
    setCellBusy(true);
    setCellError(null);
    const base = offeringPayload(cellForm);
    const result = editingOffering
      ? await patchJson(`/api/v1/admin/offerings/${editingOffering.id}`, {
          departmentId,
          ...base,
        })
      : await postJson(`/api/v1/admin/courses/${courseId}/offerings`, {
          departmentId,
          ...base,
        });
    setCellBusy(false);
    if (!result.ok) {
      setCellError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(
      editingOffering ? messages.adminOfferings.updated : messages.adminOfferings.created,
    );
    setEditingOffering(null);
    setCellForm(emptyOfferingForm);
    await load();
  };

  const onConfirmRemove = async (): Promise<void> => {
    if (!confirmRemove) return;
    setConfirmBusy(true);
    const result = await deleteJson(`/api/v1/admin/offerings/${confirmRemove.id}`);
    setConfirmBusy(false);
    if (!result.ok) {
      setConfirmRemove(null);
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminOfferings.removed);
    setConfirmRemove(null);
    if (editingOffering?.id === confirmRemove.id) {
      setEditingOffering(null);
      setCellForm(emptyOfferingForm);
    }
    await load();
  };

  const onSaveBulk = async (): Promise<void> => {
    if (!bulkForm.programId) {
      setBulkError(messages.errors.invalidInput);
      return;
    }
    setBulkBusy(true);
    setBulkError(null);
    const result = await postJson<{ createdCount: number; skippedCount: number }>(
      "/api/v1/admin/offerings",
      {
        courseIds: [...selectedCourses],
        departmentIds: [...selectedDepartments],
        ...offeringPayload(bulkForm),
      },
    );
    setBulkBusy(false);
    if (!result.ok || !result.data) {
      setBulkError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(
      `${messages.adminOfferings.bulkCreated} ${bn.format(result.data.createdCount)} · ${messages.adminOfferings.bulkSkipped}: ${bn.format(result.data.skippedCount)}`,
    );
    setBulkOpen(false);
    setSelectedCourses(new Set());
    setSelectedDepartments(new Set());
    setBulkForm(emptyOfferingForm);
    await load();
  };

  const onSaveAccordion = async (courseId: string): Promise<void> => {
    const form = getAccordionForm(courseId);
    const departmentId = accordionDepartmentIds[courseId] ?? "";
    if (!form.programId || !departmentId) {
      setAccordionError(messages.errors.invalidInput);
      return;
    }
    setAccordionBusy(true);
    setAccordionError(null);
    const result = await postJson(`/api/v1/admin/courses/${courseId}/offerings`, {
      departmentId,
      ...offeringPayload(form),
    });
    setAccordionBusy(false);
    if (!result.ok) {
      setAccordionError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(messages.adminOfferings.created);
    setAccordionForms((prev) => ({ ...prev, [courseId]: emptyOfferingForm }));
    setAccordionDepartmentIds((prev) => ({ ...prev, [courseId]: "" }));
    await load();
  };

  const toggleAccordion = (id: string): void => {
    setOpenAccordion((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderOfferingFields = (
    form: OfferingFormState,
    setForm: (updater: (prev: OfferingFormState) => OfferingFormState) => void,
    ids: { program: string; year: string; semester: string; session: string; courseType: string },
  ) => (
    <>
      <div className="flex flex-col gap-1">
        <Label htmlFor={ids.program}>{messages.adminOfferings.program}</Label>
        <Select
          value={form.programId || "none"}
          onValueChange={(value) =>
            setForm((prev) => ({ ...prev, programId: value === "none" ? "" : value }))
          }
        >
          <SelectTrigger id={ids.program} className="w-full">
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
          <Label htmlFor={ids.year}>{messages.adminOfferings.academicYear}</Label>
          <Select
            value={form.academicYear}
            onValueChange={(value) => setForm((prev) => ({ ...prev, academicYear: value }))}
          >
            <SelectTrigger id={ids.year} className="w-full">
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
          <Label htmlFor={ids.semester}>{messages.adminOfferings.semester}</Label>
          <Select
            value={form.semester || "none"}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, semester: value === "none" ? "" : value }))
            }
          >
            <SelectTrigger id={ids.semester} className="w-full">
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
        <Label htmlFor={ids.session}>{messages.adminOfferings.syllabusSession}</Label>
        <Input
          id={ids.session}
          lang="en"
          placeholder="2023-24"
          value={form.syllabusSession}
          onChange={(e) => setForm((prev) => ({ ...prev, syllabusSession: e.target.value }))}
          className="font-latin tabular-nums"
        />
        <p className="text-caption text-text-muted">{messages.adminOfferings.syllabusHint}</p>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={ids.courseType}>{messages.adminOfferings.courseType}</Label>
        <Select
          value={form.courseType}
          onValueChange={(value) =>
            setForm((prev) => ({ ...prev, courseType: value as "core" | "optional" }))
          }
        >
          <SelectTrigger id={ids.courseType} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="core">{messages.adminOfferings.courseTypeCore}</SelectItem>
            <SelectItem value="optional">{messages.adminOfferings.courseTypeOptional}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  );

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
        <Button
          type="button"
          onClick={() => {
            setBulkError(null);
            setBulkOpen(true);
          }}
          disabled={selectedCourses.size === 0 || selectedDepartments.size === 0}
        >
          <Plus aria-hidden="true" />
          {messages.adminOfferings.bulkAdd}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={facultyId || "all"}
          onValueChange={(value) => updateParams({ facultyId: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminOfferings.filterFaculty} className="w-44">
            <SelectValue placeholder={messages.adminOfferings.allFaculties} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminOfferings.allFaculties}</SelectItem>
            {faculties.map((faculty) => (
              <SelectItem key={faculty.id} value={String(faculty.id)}>
                {faculty.nameBn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={programId || "all"}
          onValueChange={(value) => updateParams({ programId: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminOfferings.filterProgram} className="w-44">
            <SelectValue placeholder={messages.adminOfferings.allPrograms} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminOfferings.allPrograms}</SelectItem>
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
          <SelectTrigger aria-label={messages.adminOfferings.filterYear} className="w-36">
            <SelectValue placeholder={messages.adminOfferings.allYears} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminOfferings.allYears}</SelectItem>
            {[1, 2, 3, 4].map((year) => (
              <SelectItem key={year} value={String(year)}>
                {yearLabel(year)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              router.push(pathname);
            }}
            className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {messages.adminOfferings.clearFilters}
          </button>
        ) : null}
      </div>

      <p className="text-small text-text-muted lg:hidden">{messages.adminOfferings.matrixBanner}</p>

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <OfferingsSkeleton />
      ) : rows.length === 0 || departments.length === 0 ? (
        <EmptyState
          icon={<BookOpen aria-hidden="true" />}
          title={
            hasFilters
              ? messages.adminOfferings.matrixSearchEmptyTitle
              : messages.adminOfferings.matrixEmptyTitle
          }
          description={
            hasFilters
              ? messages.adminOfferings.matrixSearchEmptyHint
              : messages.adminOfferings.matrixEmptyHint
          }
        />
      ) : (
        <>
          {/* Large (≥1024): matrix */}
          <div className="hidden overflow-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full border-collapse text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th
                    scope="col"
                    className="sticky top-0 left-0 z-20 min-w-56 bg-bg px-4 py-3 font-medium"
                  >
                    {messages.adminOfferings.matrixCourse}
                  </th>
                  {departments.map((dept) => (
                    <th
                      key={dept.id}
                      scope="col"
                      className="sticky top-0 z-10 min-w-36 bg-bg px-3 py-3 font-medium"
                    >
                      <span className="flex items-center gap-2">
                        <Checkbox
                          checked={selectedDepartments.has(dept.id)}
                          onCheckedChange={() => toggleDepartment(dept.id)}
                          aria-label={`${messages.adminOfferings.bulkDepartments}: ${dept.nameBn}`}
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-text">
                            {dept.nameBn}
                          </span>
                          <span className="block truncate text-caption text-text-muted" lang="en">
                            {dept.code}
                          </span>
                        </span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((course) => (
                  <tr
                    key={course.id}
                    className="border-b border-border last:border-b-0 hover:bg-surface"
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-bg px-4 py-3 text-left font-normal"
                    >
                      <span className="flex items-start gap-2">
                        <Checkbox
                          checked={selectedCourses.has(course.id)}
                          onCheckedChange={() => toggleCourse(course.id)}
                          aria-label={`${messages.adminOfferings.bulkCourses}: ${course.code}`}
                          className="mt-1"
                        />
                        <span className="min-w-0">
                          <span lang="en" className="font-latin font-medium tabular-nums text-text">
                            {course.code}
                          </span>
                          <span className="block truncate text-caption text-text-muted">
                            {course.nameBn ?? "—"}
                          </span>
                        </span>
                      </span>
                    </th>
                    {departments.map((dept) => {
                      const cellOfferings = offeringsByCell.get(`${course.id}:${dept.id}`) ?? [];
                      const key = `${course.id}:${dept.id}`;
                      const isOpen = cellKey === key;
                      return (
                        <td key={dept.id} className="px-2 py-2 align-top">
                          <Popover
                            open={isOpen}
                            onOpenChange={(open) => {
                              if (open) openCell(course.id, dept.id);
                              else setCellKey(null);
                            }}
                          >
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                aria-label={`${course.code} · ${dept.nameBn}`}
                                className="flex min-h-11 w-full flex-wrap items-center gap-1 rounded-control px-2 py-1 text-left hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                              >
                                {cellOfferings.length === 0 ? (
                                  <span className="text-text-muted">—</span>
                                ) : (
                                  cellOfferings.map((offering) => (
                                    <Badge key={offering.id} variant="primary">
                                      {offering.programs.nameBn} ·{" "}
                                      {yearLabel(offering.academicYear)}
                                      {offering.semester
                                        ? ` · ${semesterLabel(offering.semester)}`
                                        : ""}
                                    </Badge>
                                  ))
                                )}
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80" align="start">
                              <div className="flex flex-col gap-3">
                                <p className="text-small font-semibold text-text">
                                  <span lang="en" className="font-latin tabular-nums">
                                    {course.code}
                                  </span>{" "}
                                  · {dept.nameBn}
                                </p>
                                {cellOfferings.length > 0 ? (
                                  <ul className="flex flex-col gap-2">
                                    {cellOfferings.map((offering) => (
                                      <li
                                        key={offering.id}
                                        className="flex items-center gap-2 rounded-control border border-border bg-surface px-2 py-1"
                                      >
                                        <span className="min-w-0 flex-1 truncate text-caption text-text">
                                          {offering.programs.nameBn} ·{" "}
                                          {yearLabel(offering.academicYear)}
                                          {offering.semester
                                            ? ` · ${semesterLabel(offering.semester)}`
                                            : ""}
                                          {offering.syllabusSession ? (
                                            <>
                                              {" · "}
                                              <span lang="en" className="font-latin tabular-nums">
                                                {offering.syllabusSession}
                                              </span>
                                            </>
                                          ) : null}
                                        </span>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => startEditCellOffering(offering)}
                                        >
                                          {messages.adminOfferings.cellEdit}
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setConfirmRemove(offering)}
                                        >
                                          {messages.adminOfferings.cellRemove}
                                        </Button>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                                {cellError ? (
                                  <p role="alert" className="text-small text-danger">
                                    {cellError}
                                  </p>
                                ) : null}
                                {renderOfferingFields(cellForm, (updater) => setCellForm(updater), {
                                  program: "cell-program",
                                  year: "cell-year",
                                  semester: "cell-semester",
                                  session: "cell-session",
                                  courseType: "cell-course-type",
                                })}
                                <div className="flex gap-2">
                                  <Button
                                    type="button"
                                    onClick={() => void onSaveCell(course.id, dept.id)}
                                    loading={cellBusy}
                                  >
                                    {editingOffering
                                      ? messages.adminOfferings.save
                                      : messages.adminOfferings.cellAdd}
                                  </Button>
                                  {editingOffering ? (
                                    <Button
                                      type="button"
                                      variant="secondary"
                                      onClick={() => {
                                        setEditingOffering(null);
                                        setCellForm(emptyOfferingForm);
                                      }}
                                    >
                                      {messages.adminOfferings.cancel}
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            </PopoverContent>
                          </Popover>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Medium/Small (<1024): per-course accordion */}
          <div className="flex flex-col gap-3 lg:hidden">
            {filteredRows.map((course) => {
              const isOpen = openAccordion.has(course.id);
              return (
                <Card key={course.id} className="py-0">
                  <CardContent className="px-4 py-3">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleAccordion(course.id)}
                      className="flex min-h-11 w-full items-center gap-3 text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      <span className="min-w-0 flex-1">
                        <span lang="en" className="font-latin font-medium tabular-nums text-text">
                          {course.code}
                        </span>
                        <span className="block truncate text-small text-text-muted">
                          {course.nameBn ?? "—"}
                        </span>
                      </span>
                      <Badge variant="neutral">{bn.format(course.courseOfferings.length)}</Badge>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-5 shrink-0 text-text-muted transition-transform",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>
                    {isOpen ? (
                      <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
                        {accordionError ? (
                          <p role="alert" className="text-small text-danger">
                            {accordionError}
                          </p>
                        ) : null}
                        {course.courseOfferings.length === 0 ? (
                          <p className="text-small text-text-muted">
                            {messages.adminOfferings.accordionEmpty}
                          </p>
                        ) : (
                          <ul className="flex flex-col gap-2">
                            {course.courseOfferings.map((offering) => {
                              const dept = departments.find((d) => d.id === offering.departmentId);
                              return (
                                <li
                                  key={offering.id}
                                  className="flex items-center gap-2 rounded-control border border-border bg-surface px-3 py-2"
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-small font-medium text-text">
                                      {dept?.nameBn ?? "—"}
                                    </span>
                                    <span className="block truncate text-caption text-text-muted">
                                      {offering.programs.nameBn} ·{" "}
                                      {yearLabel(offering.academicYear)}
                                      {offering.semester
                                        ? ` · ${semesterLabel(offering.semester)}`
                                        : ""}
                                      {offering.syllabusSession ? (
                                        <>
                                          {" · "}
                                          <span lang="en" className="font-latin tabular-nums">
                                            {offering.syllabusSession}
                                          </span>
                                        </>
                                      ) : null}
                                    </span>
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setConfirmRemove(offering)}
                                  >
                                    {messages.adminOfferings.cellRemove}
                                  </Button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                        <div className="flex flex-col gap-3 rounded-card border border-border p-3">
                          <p className="text-small font-semibold text-text">
                            {messages.adminOfferings.addOffering}
                          </p>
                          <div className="flex flex-col gap-1">
                            <Label htmlFor={`acc-dept-${course.id}`}>
                              {messages.adminOfferings.department}
                            </Label>
                            <Select
                              value={(accordionDepartmentIds[course.id] ?? "") || "none"}
                              onValueChange={(value) =>
                                setAccordionDepartmentIds((prev) => ({
                                  ...prev,
                                  [course.id]: value === "none" ? "" : value,
                                }))
                              }
                            >
                              <SelectTrigger id={`acc-dept-${course.id}`} className="w-full">
                                <SelectValue placeholder={messages.adminOfferings.department} />
                              </SelectTrigger>
                              <SelectContent>
                                {departments.map((dept) => (
                                  <SelectItem key={dept.id} value={String(dept.id)}>
                                    {dept.nameBn}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {renderOfferingFields(
                            getAccordionForm(course.id),
                            (updater) => setAccordionFormFor(course.id, updater),
                            {
                              program: `acc-program-${course.id}`,
                              year: `acc-year-${course.id}`,
                              semester: `acc-semester-${course.id}`,
                              session: `acc-session-${course.id}`,
                              courseType: `acc-course-type-${course.id}`,
                            },
                          )}
                          <Button
                            type="button"
                            onClick={() => void onSaveAccordion(course.id)}
                            loading={accordionBusy}
                          >
                            <Save aria-hidden="true" />
                            {messages.adminOfferings.save}
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{messages.adminOfferings.bulkAdd}</DialogTitle>
            <DialogDescription>
              {messages.adminOfferings.bulkSelected}: {bn.format(selectedCourses.size)}{" "}
              {messages.adminOfferings.bulkCourses} · {bn.format(selectedDepartments.size)}{" "}
              {messages.adminOfferings.bulkDepartments}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {bulkError ? (
              <p role="alert" className="text-small text-danger">
                {bulkError}
              </p>
            ) : null}
            {renderOfferingFields(bulkForm, (updater) => setBulkForm(updater), {
              program: "bulk-program",
              year: "bulk-year",
              semester: "bulk-semester",
              session: "bulk-session",
              courseType: "bulk-course-type",
            })}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setBulkOpen(false)}
              disabled={bulkBusy}
            >
              {messages.adminOfferings.cancel}
            </Button>
            <Button type="button" onClick={() => void onSaveBulk()} loading={bulkBusy}>
              {messages.adminOfferings.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmRemove !== null}
        onOpenChange={(open) => !open && setConfirmRemove(null)}
        title={messages.adminOfferings.removeTitle}
        description={messages.adminOfferings.removeBody}
        confirmLabel={messages.adminOfferings.cellRemove}
        loading={confirmBusy}
        onConfirm={() => void onConfirmRemove()}
      />
    </div>
  );
}

export function OfferingsSkeleton() {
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
      <div className="hidden overflow-hidden rounded-card border border-border lg:block">
        <div className="flex gap-2 border-b border-border p-3">
          <div className="h-10 w-56 animate-pulse rounded-control bg-surface-2" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 w-36 animate-pulse rounded-control bg-surface-2" />
          ))}
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-2 border-b border-border p-3 last:border-b-0">
            <div className="h-10 w-56 animate-pulse rounded-control bg-surface-2" />
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="h-10 w-36 animate-pulse rounded-control bg-surface-2" />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 lg:hidden">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
