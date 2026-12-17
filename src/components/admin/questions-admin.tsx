"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Check, Eye, ExternalLink, MoreHorizontal, Pencil, Plus, Search, Send, X } from "lucide-react";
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
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge, type QuestionStatus } from "@/components/shared/status-badge";
import { getJson, postJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const bn = new Intl.NumberFormat("bn-BD");
const PAGE_SIZE = 20;

const ALL_STATUSES: QuestionStatus[] = [
  "draft",
  "in_review",
  "published",
  "rejected",
  "unpublished",
];

interface QuestionFileRow {
  id: string;
  format: string;
  originalName: string;
  sizeBytes: string;
}

interface QuestionRow {
  id: string;
  status: string;
  variant: string;
  slug: string;
  downloadCount: number;
  createdAt: string;
  course: { id: string; code: string; nameBn: string | null; nameEn: string | null };
  exam: { id: string; examYear: number; sessionLabel: string | null; kind: string };
  uploader: {
    id: string;
    name: string;
    department: { id: string; nameBn: string; slug: string } | null;
  };
  files: QuestionFileRow[];
}

interface QuestionListResult {
  rows: QuestionRow[];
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

interface UploaderOption {
  id: string;
  name: string;
}

interface BulkResult {
  updated: string[];
  skipped: string[];
}

function kindLabel(kind: string): string {
  if (kind === "improvement") return messages.adminUpload.kindImprovement;
  if (kind === "special") return messages.adminUpload.kindSpecial;
  return messages.adminUpload.kindRegular;
}

function statusLabel(status: string): string {
  switch (status) {
    case "draft":
      return messages.adminQuestions.statusDraft;
    case "in_review":
      return messages.adminQuestions.statusInReview;
    case "published":
      return messages.adminQuestions.statusPublished;
    case "rejected":
      return messages.adminQuestions.statusRejected;
    case "unpublished":
      return messages.adminQuestions.statusUnpublished;
    default:
      return status;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bn.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${bn.format(Math.round(bytes / 1024))} KB`;
  return `${bn.format(Math.round((bytes / (1024 * 1024)) * 10) / 10)} MB`;
}

export function QuestionsAdmin({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const search = searchParams.get("search") ?? "";
  const statusParam = searchParams.get("status") ?? "";
  const departmentId = searchParams.get("departmentId") ?? "";
  const programId = searchParams.get("programId") ?? "";
  const examYear = searchParams.get("examYear") ?? "";
  const uploaderId = searchParams.get("uploaderId") ?? "";
  const courseId = searchParams.get("courseId") ?? "";

  const selectedStatuses = useMemo(
    () =>
      statusParam
        .split(",")
        .map((value) => value.trim())
        .filter((value): value is QuestionStatus =>
          (ALL_STATUSES as readonly string[]).includes(value),
        ),
    [statusParam],
  );

  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [uploaders, setUploaders] = useState<UploaderOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [drawerRow, setDrawerRow] = useState<QuestionRow | null>(null);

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
      search,
      page: String(page),
      pageSize: String(PAGE_SIZE),
    });
    if (statusParam) params.set("status", statusParam);
    if (departmentId) params.set("departmentId", departmentId);
    if (programId) params.set("programId", programId);
    if (examYear) params.set("examYear", examYear);
    if (uploaderId) params.set("uploaderId", uploaderId);
    if (courseId) params.set("courseId", courseId);

    const [listResult, programResult, departmentResult] = await Promise.all([
      getJson<QuestionListResult>(`/api/v1/admin/questions?${params.toString()}`),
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
    setSelected(new Set());
  }, [search, page, statusParam, departmentId, programId, examYear, uploaderId, courseId]);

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
    let cancelled = false;
    void (async () => {
      if (cancelled || !isSuperAdmin) return;
      const seen = new Map<string, UploaderOption>();
      for (const row of rows) {
        seen.set(row.uploader.id, { id: row.uploader.id, name: row.uploader.name });
      }
      setUploaders((prev) => {
        const merged = new Map(prev.map((u) => [u.id, u]));
        for (const [id, option] of seen) {
          merged.set(id, option);
        }
        return [...merged.values()];
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [rows, isSuperAdmin]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(
    search || statusParam || departmentId || programId || examYear || uploaderId || courseId,
  );

  const toggleStatus = (status: QuestionStatus): void => {
    const next = new Set(selectedStatuses);
    if (next.has(status)) {
      next.delete(status);
    } else {
      next.add(status);
    }
    updateParams({ status: [...next].join(",") });
  };

  const toggleRow = (id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allSelected = rows.length > 0 && rows.every((row) => selected.has(row.id));
  const toggleAll = (): void => {
    setSelected((prev) => {
      if (rows.every((row) => prev.has(row.id))) {
        return new Set();
      }
      return new Set(rows.map((row) => row.id));
    });
  };

  const runBulk = async (action: "submit_for_review" | "approve" | "unpublish"): Promise<void> => {
    if (selected.size === 0) return;
    setBulkBusy(true);
    const result = await postJson<BulkResult>(`/api/v1/admin/questions?action=${action}`, {
      ids: [...selected],
    });
    setBulkBusy(false);
    if (!result.ok || !result.data) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminQuestions.bulkDone);
    if (result.data.skipped.length > 0) {
      toast.warning(messages.adminQuestions.bulkSkipped);
    }
    await load();
  };

  const examYears = useMemo(() => {
    const years = new Set<number>();
    for (const row of rows) {
      years.add(row.exam.examYear);
    }
    return [...years].sort((a, b) => b - a);
  }, [rows]);

  const activeFilterChips: { key: string; label: string; clear: () => void }[] = [];
  if (search) {
    activeFilterChips.push({
      key: "search",
      label: search,
      clear: () => {
        setSearchInput("");
        updateParams({ search: "" });
      },
    });
  }
  for (const status of selectedStatuses) {
    activeFilterChips.push({
      key: `status-${status}`,
      label: statusLabel(status),
      clear: () => toggleStatus(status),
    });
  }
  if (departmentId) {
    const dept = departments.find((d) => d.id === departmentId);
    activeFilterChips.push({
      key: "departmentId",
      label: dept?.nameBn ?? departmentId,
      clear: () => updateParams({ departmentId: "" }),
    });
  }
  if (programId) {
    const prog = programs.find((p) => p.id === programId);
    activeFilterChips.push({
      key: "programId",
      label: prog?.nameBn ?? programId,
      clear: () => updateParams({ programId: "" }),
    });
  }
  if (examYear) {
    activeFilterChips.push({
      key: "examYear",
      label: examYear,
      clear: () => updateParams({ examYear: "" }),
    });
  }
  if (uploaderId) {
    const up = uploaders.find((u) => u.id === uploaderId);
    activeFilterChips.push({
      key: "uploaderId",
      label: up?.name ?? uploaderId,
      clear: () => updateParams({ uploaderId: "" }),
    });
  }
  if (courseId) {
    activeFilterChips.push({
      key: "courseId",
      label: courseId,
      clear: () => updateParams({ courseId: "" }),
    });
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
            aria-label={messages.adminQuestions.searchLabel}
            placeholder={messages.adminQuestions.searchPlaceholder}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="pl-9"
          />
        </form>
        <Button type="button" asChild>
          <Link href="/admin/questions/new?focus=1">
            <Plus aria-hidden="true" />
            {messages.adminQuestions.newUpload}
          </Link>
        </Button>
      </div>

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label={messages.adminQuestions.filterStatus}
      >
        {ALL_STATUSES.map((status) => {
          const active = selectedStatuses.includes(status);
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStatus(status)}
              className={cn(
                "inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-small font-medium focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                active
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-bg text-text hover:bg-surface",
              )}
            >
              {active ? <Check aria-hidden="true" className="size-4" /> : null}
              {statusLabel(status)}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={departmentId || "all"}
          onValueChange={(value) => updateParams({ departmentId: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminQuestions.filterDepartment} className="w-44">
            <SelectValue placeholder={messages.adminQuestions.allDepartments} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminQuestions.allDepartments}</SelectItem>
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
          <SelectTrigger aria-label={messages.adminQuestions.filterProgram} className="w-44">
            <SelectValue placeholder={messages.adminQuestions.allPrograms} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminQuestions.allPrograms}</SelectItem>
            {programs.map((program) => (
              <SelectItem key={program.id} value={String(program.id)}>
                {program.nameBn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={examYear || "all"}
          onValueChange={(value) => updateParams({ examYear: value === "all" ? "" : value })}
        >
          <SelectTrigger aria-label={messages.adminQuestions.filterYear} className="w-36">
            <SelectValue placeholder={messages.adminQuestions.allYears} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{messages.adminQuestions.allYears}</SelectItem>
            {examYears.map((year) => (
              <SelectItem key={year} value={String(year)}>
                <span lang="en" className="font-latin tabular-nums">
                  {year}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isSuperAdmin ? (
          <Select
            value={uploaderId || "all"}
            onValueChange={(value) => updateParams({ uploaderId: value === "all" ? "" : value })}
          >
            <SelectTrigger aria-label={messages.adminQuestions.filterUploader} className="w-44">
              <SelectValue placeholder={messages.adminQuestions.allUploaders} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminQuestions.allUploaders}</SelectItem>
              {uploaders.map((uploader) => (
                <SelectItem key={uploader.id} value={String(uploader.id)}>
                  {uploader.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              router.push(pathname);
            }}
            className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {messages.adminQuestions.clearFilters}
          </button>
        ) : null}
      </div>

      {activeFilterChips.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-2"
          aria-label={messages.adminQuestions.activeFilters}
        >
          {activeFilterChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-surface px-3 text-small text-text"
            >
              {chip.label}
              <button
                type="button"
                aria-label={messages.adminQuestions.removeFilter}
                onClick={chip.clear}
                className="inline-flex size-6 items-center justify-center rounded-full hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X aria-hidden="true" className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {selected.size > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-border bg-surface px-3 py-2">
          <span className="text-small font-medium text-text">
            {bn.format(selected.size)} {messages.adminQuestions.selectedCount}
          </span>
          <Button
            type="button"
            size="sm"
            onClick={() => void runBulk("submit_for_review")}
            loading={bulkBusy}
          >
            <Send aria-hidden="true" />
            {messages.adminQuestions.bulkSubmit}
          </Button>
          {isSuperAdmin ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void runBulk("approve")}
                loading={bulkBusy}
              >
                <Check aria-hidden="true" />
                {messages.adminQuestions.bulkApprove}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void runBulk("unpublish")}
                loading={bulkBusy}
              >
                {messages.adminQuestions.bulkUnpublish}
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <QuestionsSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<BookOpen aria-hidden="true" />}
          title={
            hasFilters
              ? messages.adminQuestions.searchEmptyTitle
              : messages.adminQuestions.emptyTitle
          }
          description={
            hasFilters ? messages.adminQuestions.searchEmptyHint : messages.adminQuestions.emptyHint
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={() => toggleAll()}
                      aria-label={messages.adminQuestions.selectAll}
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminQuestions.course}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminQuestions.exam}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminQuestions.status}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminQuestions.files}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminQuestions.uploader}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminQuestions.created}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{messages.adminQuestions.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border last:border-b-0 hover:bg-surface"
                  >
                    <td className="px-4 py-3">
                      <Checkbox
                        checked={selected.has(row.id)}
                        onCheckedChange={() => toggleRow(row.id)}
                        aria-label={messages.adminQuestions.selectRow}
                      />
                    </td>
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
                      <StatusBadge status={row.status as QuestionStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1">
                        {row.files.map((file) => (
                          <Badge key={file.id} variant="neutral">
                            <span lang="en" className="font-latin uppercase">
                              {file.format}
                            </span>
                          </Badge>
                        ))}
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
                    <td className="px-4 py-3 text-text-muted">
                      {formatDateBn(new Date(row.createdAt))}
                    </td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={messages.adminQuestions.actions}
                            className="inline-flex size-11 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                          >
                            <MoreHorizontal aria-hidden="true" className="size-5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setDrawerRow(row)}>
                            <Eye aria-hidden="true" className="size-4" />
                            {messages.adminQuestions.view}
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/questions/${row.id}`}>
                              <Pencil aria-hidden="true" className="size-4" />
                              {messages.adminQuestions.openFullPage}
                            </Link>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <Card className="py-0">
                  <CardContent className="flex items-start gap-3 px-4 py-3">
                    <Checkbox
                      checked={selected.has(row.id)}
                      onCheckedChange={() => toggleRow(row.id)}
                      aria-label={messages.adminQuestions.selectRow}
                      className="mt-1"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-text">
                          <span lang="en" className="font-latin tabular-nums">
                            {row.course.code}
                          </span>{" "}
                          · {row.course.nameBn ?? "—"}
                        </p>
                        <StatusBadge status={row.status as QuestionStatus} />
                      </div>
                      <p className="mt-1 text-caption text-text-muted">
                        <span lang="en" className="font-latin tabular-nums">
                          {row.exam.examYear}
                        </span>{" "}
                        · {kindLabel(row.exam.kind)} · {row.uploader.name}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-1">
                        {row.files.map((file) => (
                          <Badge key={file.id} variant="neutral">
                            <span lang="en" className="font-latin uppercase">
                              {file.format}
                            </span>
                          </Badge>
                        ))}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setDrawerRow(row)}
                        >
                          <Eye aria-hidden="true" />
                          {messages.adminQuestions.view}
                        </Button>
                        <Button type="button" variant="ghost" size="sm" asChild>
                          <Link href={`/admin/questions/${row.id}`}>
                            <Pencil aria-hidden="true" />
                            {messages.adminQuestions.edit}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}

      <Sheet open={drawerRow !== null} onOpenChange={(open) => !open && setDrawerRow(null)}>
        <SheetContent
          side="right"
          className="max-sm:inset-0 max-sm:h-full max-sm:w-full max-sm:max-w-none sm:w-[520px] sm:max-w-[520px]"
        >
          <SheetHeader>
            <SheetTitle>{messages.adminQuestions.drawerTitle}</SheetTitle>
            <SheetDescription>
              {drawerRow ? (
                <>
                  <span lang="en" className="font-latin tabular-nums">
                    {drawerRow.course.code}
                  </span>{" "}
                  · {drawerRow.course.nameBn ?? ""}
                </>
              ) : null}
            </SheetDescription>
          </SheetHeader>
          {drawerRow ? (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
              <div className="flex items-center gap-2">
                <StatusBadge status={drawerRow.status as QuestionStatus} />
                <span className="text-caption text-text-muted">
                  {messages.adminQuestions.uploader}: {drawerRow.uploader.name}
                </span>
              </div>
              <dl className="flex flex-col gap-2 text-small">
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.course}</dt>
                  <dd className="font-medium text-text">
                    <span lang="en" className="font-latin tabular-nums">
                      {drawerRow.course.code}
                    </span>{" "}
                    · {drawerRow.course.nameBn ?? ""}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.exam}</dt>
                  <dd className="font-medium text-text">
                    <span lang="en" className="font-latin tabular-nums">
                      {drawerRow.exam.examYear}
                    </span>
                    {drawerRow.exam.sessionLabel ? ` (${drawerRow.exam.sessionLabel})` : ""} ·{" "}
                    {kindLabel(drawerRow.exam.kind)}
                    {drawerRow.variant ? ` · ${drawerRow.variant}` : ""}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.created}</dt>
                  <dd className="text-text">{formatDateBn(new Date(drawerRow.createdAt))}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminQuestions.downloads}</dt>
                  <dd className="text-text tabular-nums">{bn.format(drawerRow.downloadCount)}</dd>
                </div>
              </dl>
              <div className="flex flex-col gap-2">
                <p className="text-small font-semibold text-text">
                  {messages.adminQuestions.files}
                </p>
                {drawerRow.files.length === 0 ? (
                  <p className="text-small text-text-muted">{messages.adminQuestions.noFiles}</p>
                ) : (
                  <ul className="flex flex-col gap-1 text-small">
                    {drawerRow.files.map((file) => (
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
                )}
              </div>
            </div>
          ) : null}
          <SheetFooter>
            {drawerRow ? (
              <Button type="button" asChild>
                <Link href={`/admin/questions/${drawerRow.id}`}>
                  <ExternalLink aria-hidden="true" />
                  {messages.adminQuestions.openFullPage}
                </Link>
              </Button>
            ) : null}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function QuestionsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
