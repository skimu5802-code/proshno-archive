"use client";

import { useCallback, useEffect, useState } from "react";
import { FolderTree, MoreHorizontal, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DepartmentMonogram } from "@/components/admin/department-monogram";
import { EmptyState } from "@/components/shared/empty-state";
import { deleteJson, getJson, patchJson, postJson } from "@/lib/api-client";
import { slugify } from "@/lib/course-code";
import { messages } from "@/lib/messages";

const bn = new Intl.NumberFormat("bn-BD");

interface Faculty {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
}

interface DepartmentRow {
  id: string;
  code: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
  isActive: boolean;
  facultyId: string | null;
  faculties: { id: string; slug: string; nameBn: string; nameEn: string; sortOrder: number } | null;
  _count: { courseOfferings: number; managerDepartments: number };
}

interface Impact {
  offerings: number;
  managers: number;
  students: number;
}

export function DepartmentsAdmin() {
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<DepartmentRow[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [form, setForm] = useState({
    facultyId: "",
    code: "",
    slug: "",
    slugTouched: false,
    nameBn: "",
    nameEn: "",
    sortOrder: "0",
    isActive: true,
  });
  const [newFacultyOpen, setNewFacultyOpen] = useState(false);
  const [facultyForm, setFacultyForm] = useState({
    slug: "",
    nameBn: "",
    nameEn: "",
    sortOrder: "0",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<DepartmentRow | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<DepartmentRow | null>(null);
  const [impact, setImpact] = useState<Impact | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async (term: string) => {
    setLoading(true);
    setError(null);
    const [deptResult, facultyResult] = await Promise.all([
      getJson<DepartmentRow[]>(`/api/v1/admin/departments?search=${encodeURIComponent(term)}`),
      getJson<Faculty[]>("/api/v1/admin/faculties"),
    ]);
    setLoading(false);
    if (!deptResult.ok || !deptResult.data) {
      setError(deptResult.error?.message ?? messages.errors.internal);
      return;
    }
    setRows(deptResult.data);
    if (facultyResult.ok && facultyResult.data) {
      setFaculties(facultyResult.data);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await load(search);
    })();
    return () => {
      cancelled = true;
    };
  }, [search, load]);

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

  const openCreate = (): void => {
    setEditing(null);
    setForm({
      facultyId: "",
      code: "",
      slug: "",
      slugTouched: false,
      nameBn: "",
      nameEn: "",
      sortOrder: "0",
      isActive: true,
    });
    setNewFacultyOpen(false);
    setFacultyForm({ slug: "", nameBn: "", nameEn: "", sortOrder: "0" });
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = (row: DepartmentRow): void => {
    setEditing(row);
    setForm({
      facultyId: row.facultyId ?? "",
      code: row.code,
      slug: row.slug,
      slugTouched: true,
      nameBn: row.nameBn,
      nameEn: row.nameEn,
      sortOrder: String(row.sortOrder),
      isActive: row.isActive,
    });
    setNewFacultyOpen(false);
    setFormError(null);
    setSheetOpen(true);
  };

  const onNameEnChange = (value: string): void => {
    setForm((prev) => ({
      ...prev,
      nameEn: value,
      slug: prev.slugTouched ? prev.slug : slugify(value),
    }));
  };

  const onSave = async (): Promise<void> => {
    setSaving(true);
    setFormError(null);
    const payload = {
      facultyId: form.facultyId ? form.facultyId : null,
      code: form.code.trim().toUpperCase(),
      slug: form.slug.trim(),
      nameBn: form.nameBn.trim(),
      nameEn: form.nameEn.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
    };
    const result = editing
      ? await patchJson(`/api/v1/admin/departments/${editing.id}`, payload)
      : await postJson("/api/v1/admin/departments", payload);
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(editing ? messages.adminDepartments.updated : messages.adminDepartments.created);
    setSheetOpen(false);
    await load(search);
  };

  const onCreateFaculty = async (): Promise<void> => {
    setSaving(true);
    setFormError(null);
    const result = await postJson<Faculty>("/api/v1/admin/faculties", {
      slug: facultyForm.slug.trim() || slugify(facultyForm.nameEn),
      nameBn: facultyForm.nameBn.trim(),
      nameEn: facultyForm.nameEn.trim(),
      sortOrder: Number(facultyForm.sortOrder) || 0,
    });
    setSaving(false);
    if (!result.ok || !result.data) {
      setFormError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(messages.adminDepartments.facultyCreated);
    setFaculties((prev) =>
      [...prev, result.data as Faculty].sort((a, b) => a.sortOrder - b.sortOrder),
    );
    setForm((prev) => ({ ...prev, facultyId: String((result.data as Faculty).id) }));
    setNewFacultyOpen(false);
  };

  const onToggleActive = async (row: DepartmentRow, next: boolean): Promise<void> => {
    if (!next) {
      const impactResult = await getJson<Impact>(`/api/v1/admin/departments/${row.id}/impact`);
      setImpact(impactResult.ok && impactResult.data ? impactResult.data : null);
      setConfirmDeactivate(row);
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, isActive: true } : r)));
    const result = await patchJson(`/api/v1/admin/departments/${row.id}`, { isActive: true });
    if (!result.ok) {
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, isActive: false } : r)));
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminDepartments.activated);
  };

  const onConfirmDeactivate = async (): Promise<void> => {
    if (!confirmDeactivate) return;
    setConfirmBusy(true);
    const result = await patchJson(`/api/v1/admin/departments/${confirmDeactivate.id}`, {
      isActive: false,
    });
    setConfirmBusy(false);
    if (!result.ok) {
      setConfirmDeactivate(null);
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    setRows((prev) =>
      prev.map((r) => (r.id === confirmDeactivate.id ? { ...r, isActive: false } : r)),
    );
    toast.success(messages.adminDepartments.deactivated);
    setConfirmDeactivate(null);
  };

  const onConfirmDelete = async (): Promise<void> => {
    if (!confirmDelete) return;
    setConfirmBusy(true);
    const result = await deleteJson(`/api/v1/admin/departments/${confirmDelete.id}`);
    setConfirmBusy(false);
    if (!result.ok) {
      setConfirmDelete(null);
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminDepartments.deleted);
    setConfirmDelete(null);
    await load(search);
  };

  const openDelete = async (row: DepartmentRow): Promise<void> => {
    const impactResult = await getJson<Impact>(`/api/v1/admin/departments/${row.id}/impact`);
    setImpact(impactResult.ok && impactResult.data ? impactResult.data : null);
    setConfirmDelete(row);
  };

  const impactText = impact
    ? `${messages.adminDepartments.impactOfferings}: ${bn.format(impact.offerings)} · ${messages.adminDepartments.impactManagers}: ${bn.format(impact.managers)} · ${messages.adminDepartments.impactStudents}: ${bn.format(impact.students)}`
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
          />
          <Input
            type="search"
            aria-label={messages.adminDepartments.searchPlaceholder}
            placeholder={messages.adminDepartments.searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus aria-hidden="true" />
          {messages.adminDepartments.newDepartment}
        </Button>
      </div>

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
          icon={<FolderTree aria-hidden="true" />}
          title={
            search
              ? messages.adminDepartments.searchEmptyTitle
              : messages.adminDepartments.emptyTitle
          }
          description={
            search ? messages.adminDepartments.searchEmptyHint : messages.adminDepartments.emptyHint
          }
        />
      ) : (
        <>
          {/* ≥1024 table */}
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.monogram}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.name}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.code}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.faculty}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.sortOrder}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.active}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.courses}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminDepartments.managers}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{messages.adminDepartments.actions}</span>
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
                      <DepartmentMonogram
                        nameBn={row.nameBn}
                        code={row.code}
                        facultySortOrder={row.faculties?.sortOrder ?? null}
                        size="sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-text">{row.nameBn}</span>
                      <span className="block text-caption text-text-muted" lang="en">
                        {row.nameEn}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span lang="en" className="font-latin tabular-nums">
                        {row.code}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-text-muted">{row.faculties?.nameBn ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{bn.format(row.sortOrder)}</td>
                    <td className="px-4 py-3">
                      <Switch
                        checked={row.isActive}
                        onCheckedChange={(next) => void onToggleActive(row, next)}
                        aria-label={`${messages.adminDepartments.active}: ${row.nameBn}`}
                      />
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {bn.format(row._count.courseOfferings)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {bn.format(row._count.managerDepartments)}
                    </td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={messages.adminDepartments.actions}
                            className="inline-flex size-11 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                          >
                            <MoreHorizontal aria-hidden="true" className="size-5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(row)}>
                            <Pencil aria-hidden="true" className="size-4" />
                            {messages.adminDepartments.edit}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => void openDelete(row)}
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                            {messages.adminDepartments.delete}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* <1024 cards */}
          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <Card className="py-0">
                  <CardContent className="flex items-center gap-3 px-4 py-3">
                    <DepartmentMonogram
                      nameBn={row.nameBn}
                      code={row.code}
                      facultySortOrder={row.faculties?.sortOrder ?? null}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-text">{row.nameBn}</p>
                      <p className="truncate text-caption text-text-muted" lang="en">
                        {row.nameEn} · <span className="font-latin tabular-nums">{row.code}</span>
                      </p>
                      <p className="text-caption text-text-muted">
                        {messages.adminDepartments.courses}: {bn.format(row._count.courseOfferings)}
                      </p>
                    </div>
                    <Switch
                      checked={row.isActive}
                      onCheckedChange={(next) => void onToggleActive(row, next)}
                      aria-label={`${messages.adminDepartments.active}: ${row.nameBn}`}
                    />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={messages.adminDepartments.actions}
                          className="inline-flex size-11 items-center justify-center rounded-control text-text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        >
                          <MoreHorizontal aria-hidden="true" className="size-5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEdit(row)}>
                          <Pencil aria-hidden="true" className="size-4" />
                          {messages.adminDepartments.edit}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => void openDelete(row)}
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                          {messages.adminDepartments.delete}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="max-sm:inset-0 max-sm:h-full max-sm:w-full max-sm:max-w-none"
        >
          <SheetHeader>
            <SheetTitle>
              {editing
                ? messages.adminDepartments.editDepartment
                : messages.adminDepartments.createDepartment}
            </SheetTitle>
            <SheetDescription>{messages.adminDepartments.name}</SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
            {formError ? (
              <p role="alert" className="text-small text-danger">
                {formError}
              </p>
            ) : null}

            <div className="flex flex-col gap-1">
              <Label htmlFor="dept-faculty">{messages.adminDepartments.faculty}</Label>
              <Select
                value={form.facultyId || "none"}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, facultyId: value === "none" ? "" : value }))
                }
              >
                <SelectTrigger id="dept-faculty" className="w-full">
                  <SelectValue placeholder={messages.adminDepartments.noFaculty} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{messages.adminDepartments.noFaculty}</SelectItem>
                  {faculties.map((faculty) => (
                    <SelectItem key={faculty.id} value={String(faculty.id)}>
                      {faculty.nameBn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <button
                type="button"
                onClick={() => setNewFacultyOpen((prev) => !prev)}
                className="inline-flex min-h-11 items-center gap-1 self-start text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <Plus aria-hidden="true" className="size-4" />
                {messages.adminDepartments.newFaculty}
              </button>
            </div>

            {newFacultyOpen ? (
              <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-3">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="faculty-name-bn">{messages.adminDepartments.facultyNameBn}</Label>
                  <Input
                    id="faculty-name-bn"
                    value={facultyForm.nameBn}
                    onChange={(e) => setFacultyForm((p) => ({ ...p, nameBn: e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="faculty-name-en">{messages.adminDepartments.facultyNameEn}</Label>
                  <Input
                    id="faculty-name-en"
                    value={facultyForm.nameEn}
                    onChange={(e) => setFacultyForm((p) => ({ ...p, nameEn: e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="faculty-slug">{messages.adminDepartments.facultySlug}</Label>
                  <Input
                    id="faculty-slug"
                    lang="en"
                    value={facultyForm.slug}
                    onChange={(e) => setFacultyForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder={slugify(facultyForm.nameEn) || "science"}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="faculty-sort">{messages.adminDepartments.sortOrder}</Label>
                  <Input
                    id="faculty-sort"
                    type="number"
                    inputMode="numeric"
                    value={facultyForm.sortOrder}
                    onChange={(e) => setFacultyForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  />
                </div>
                <Button type="button" onClick={() => void onCreateFaculty()} loading={saving}>
                  <Plus aria-hidden="true" />
                  {messages.adminDepartments.createFaculty}
                </Button>
              </div>
            ) : null}

            <div className="flex flex-col gap-1">
              <Label htmlFor="dept-code">{messages.adminDepartments.code}</Label>
              <Input
                id="dept-code"
                lang="en"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                className="font-latin uppercase"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="dept-name-en">{messages.adminDepartments.nameEn}</Label>
              <Input
                id="dept-name-en"
                lang="en"
                value={form.nameEn}
                onChange={(e) => onNameEnChange(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="dept-slug">{messages.adminDepartments.slug}</Label>
              <Input
                id="dept-slug"
                lang="en"
                value={form.slug}
                onChange={(e) =>
                  setForm((p) => ({ ...p, slug: e.target.value, slugTouched: true }))
                }
                className="font-latin"
              />
              <p className="text-caption text-text-muted">{messages.adminDepartments.slugHint}</p>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="dept-name-bn">{messages.adminDepartments.nameBn}</Label>
              <Input
                id="dept-name-bn"
                value={form.nameBn}
                onChange={(e) => setForm((p) => ({ ...p, nameBn: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="dept-sort">{messages.adminDepartments.sortOrder}</Label>
              <Input
                id="dept-sort"
                type="number"
                inputMode="numeric"
                value={form.sortOrder}
                onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="dept-active">{messages.adminDepartments.active}</Label>
              <Switch
                id="dept-active"
                checked={form.isActive}
                onCheckedChange={(next) => setForm((p) => ({ ...p, isActive: next }))}
              />
            </div>
          </div>

          <SheetFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSheetOpen(false)}
              disabled={saving}
            >
              <X aria-hidden="true" />
              {messages.adminDepartments.cancel}
            </Button>
            <Button type="button" onClick={() => void onSave()} loading={saving}>
              <Save aria-hidden="true" />
              {messages.adminDepartments.save}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDeactivate !== null}
        onOpenChange={(open) => !open && setConfirmDeactivate(null)}
        title={messages.adminDepartments.deactivateTitle}
        description={impactText ?? messages.adminDepartments.deactivateBody}
        confirmLabel={messages.adminDepartments.confirm}
        loading={confirmBusy}
        onConfirm={() => void onConfirmDeactivate()}
      />
      <ConfirmDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={messages.adminDepartments.deleteTitle}
        description={impactText ?? messages.adminDepartments.deleteBody}
        confirmLabel={messages.adminDepartments.delete}
        loading={confirmBusy}
        onConfirm={() => void onConfirmDelete()}
      />
    </div>
  );
}

export function DepartmentsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="flex gap-3">
        <div className="h-12 flex-1 animate-pulse rounded-control bg-surface-2" />
        <div className="h-12 w-40 animate-pulse rounded-control bg-surface-2" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
