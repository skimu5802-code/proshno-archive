"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Save, Search, UserCog, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/empty-state";
import { getJson } from "@/lib/api-client";
import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

interface ManagerRow {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  departmentIds: string[];
  uploadedCount: number;
}

interface ManagerDetail {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  departmentIds: string[];
  activity: { uploads: number; approvals: number; returns: number };
}

interface DepartmentOption {
  id: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  isActive: boolean;
  faculty: { id: string; nameBn: string; nameEn: string; sortOrder: number } | null;
}

async function putJson<T>(
  url: string,
  body: unknown,
): Promise<{ ok: boolean; data?: T; error?: { message: string } }> {
  try {
    const response = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = (await response.json()) as { data?: T; error?: { message: string } };
    return { ok: response.ok, data: payload.data, error: payload.error };
  } catch {
    return { ok: false, error: { message: messages.errors.internal } };
  }
}

export function ManagersAdmin() {
  const [managers, setManagers] = useState<ManagerRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ManagerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDepartments, setSelectedDepartments] = useState<Set<string>>(new Set());
  const [savedDepartments, setSavedDepartments] = useState<Set<string>>(new Set());
  const [deptSearch, setDeptSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [mobileDetail, setMobileDetail] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [managersResult, departmentsResult] = await Promise.all([
      getJson<ManagerRow[]>(`/api/v1/admin/managers?search=${encodeURIComponent(search)}`),
      getJson<DepartmentOption[]>("/api/v1/admin/managers/departments"),
    ]);
    setLoading(false);
    if (!managersResult.ok || !managersResult.data) {
      setError(managersResult.error?.message ?? messages.errors.internal);
      return;
    }
    if (!departmentsResult.ok || !departmentsResult.data) {
      setError(departmentsResult.error?.message ?? messages.errors.internal);
      return;
    }
    setManagers(managersResult.data);
    setDepartments(departmentsResult.data);
  }, [search]);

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

  const openManager = useCallback(async (id: string) => {
    setSelectedId(id);
    setMobileDetail(true);
    setDetailLoading(true);
    const result = await getJson<ManagerDetail>(`/api/v1/admin/managers/${id}`);
    setDetailLoading(false);
    if (!result.ok || !result.data) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    setDetail(result.data);
    const ids = new Set(result.data.departmentIds);
    setSelectedDepartments(ids);
    setSavedDepartments(ids);
  }, []);

  const isDirty = useMemo(() => {
    if (selectedDepartments.size !== savedDepartments.size) return true;
    for (const id of selectedDepartments) {
      if (!savedDepartments.has(id)) return true;
    }
    return false;
  }, [selectedDepartments, savedDepartments]);

  const grouped = useMemo(() => {
    const term = deptSearch.trim().toLowerCase();
    const filtered = departments.filter(
      (dept) =>
        !term ||
        dept.nameBn.toLowerCase().includes(term) ||
        dept.nameEn.toLowerCase().includes(term) ||
        dept.slug.toLowerCase().includes(term),
    );
    const groups = new Map<string, { facultyName: string; items: DepartmentOption[] }>();
    for (const dept of filtered) {
      const key = dept.faculty?.id ?? "none";
      const name = dept.faculty?.nameBn ?? messages.adminManagers.noFaculty;
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(dept);
      } else {
        groups.set(key, { facultyName: name, items: [dept] });
      }
    }
    return [...groups.values()];
  }, [departments, deptSearch]);

  const toggleDepartment = (id: string, checked: boolean): void => {
    setSelectedDepartments((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const save = async (): Promise<void> => {
    if (!selectedId) return;
    setSaving(true);
    const result = await putJson(`/api/v1/admin/managers/${selectedId}/departments`, {
      departmentIds: [...selectedDepartments],
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminManagers.saved);
    setSavedDepartments(new Set(selectedDepartments));
    void load();
  };

  const detailPanel = (
    <div className="flex flex-col gap-4">
      {detailLoading ? (
        <ManagersSkeleton />
      ) : !detail ? (
        <p className="text-small text-text-muted">{messages.adminManagers.noSelection}</p>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-col gap-2 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-h3 font-semibold text-text">{detail.name}</h3>
                  <p lang="en" className="truncate font-latin text-caption text-text-muted">
                    {detail.email}
                  </p>
                </div>
                {!detail.isActive ? (
                  <Badge variant="danger">{messages.adminManagers.inactiveBadge}</Badge>
                ) : null}
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-control bg-surface px-2 py-2">
                  <dt className="text-caption text-text-muted">{messages.adminManagers.uploads}</dt>
                  <dd className="text-h3 font-semibold tabular-nums text-text">
                    {formatNumberBn(detail.activity.uploads)}
                  </dd>
                </div>
                <div className="rounded-control bg-surface px-2 py-2">
                  <dt className="text-caption text-text-muted">
                    {messages.adminManagers.approvals}
                  </dt>
                  <dd className="text-h3 font-semibold tabular-nums text-text">
                    {formatNumberBn(detail.activity.approvals)}
                  </dd>
                </div>
                <div className="rounded-control bg-surface px-2 py-2">
                  <dt className="text-caption text-text-muted">{messages.adminManagers.returns}</dt>
                  <dd className="text-h3 font-semibold tabular-nums text-text">
                    {formatNumberBn(detail.activity.returns)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-3 px-4 py-3">
              <div>
                <h3 className="text-h3 font-semibold text-text">
                  {messages.adminManagers.departmentsTitle}
                </h3>
                <p className="text-caption text-text-muted">
                  {messages.adminManagers.departmentsHint}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="dept-search">{messages.adminManagers.searchDepartments}</Label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
                  />
                  <Input
                    id="dept-search"
                    value={deptSearch}
                    onChange={(e) => setDeptSearch(e.target.value)}
                    placeholder={messages.adminManagers.searchDepartments}
                    className="pl-9"
                    type="search"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedDepartments(new Set(departments.map((d) => d.id)))}
                >
                  <Check aria-hidden="true" />
                  {messages.adminManagers.selectAll}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDepartments(new Set())}
                >
                  <X aria-hidden="true" />
                  {messages.adminManagers.clearAll}
                </Button>
              </div>
              <div className="flex max-h-[50vh] flex-col gap-4 overflow-y-auto pr-1 lg:max-h-[55vh]">
                {grouped.map((group) => (
                  <fieldset key={group.facultyName} className="flex flex-col gap-1">
                    <legend className="text-small font-semibold text-text">
                      {group.facultyName}
                    </legend>
                    {group.items.map((dept) => (
                      <label
                        key={dept.id}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-small text-text hover:bg-surface"
                      >
                        <Checkbox
                          checked={selectedDepartments.has(dept.id)}
                          onCheckedChange={(checked) => toggleDepartment(dept.id, checked === true)}
                          aria-label={dept.nameBn}
                        />
                        <span className="min-w-0 flex-1 truncate">{dept.nameBn}</span>
                        <span
                          lang="en"
                          className="shrink-0 font-latin text-caption text-text-muted"
                        >
                          {dept.nameEn}
                        </span>
                        {!dept.isActive ? (
                          <Badge variant="neutral">{messages.adminUsers.activeNo}</Badge>
                        ) : null}
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
            </CardContent>
          </Card>

          {isDirty ? (
            <div className="sticky bottom-0 z-30 -mx-4 border-t border-border bg-bg px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
              <p className="mb-2 text-caption text-text-muted">
                {messages.adminManagers.dirtyHint}
              </p>
              <Button
                type="button"
                onClick={() => void save()}
                loading={saving}
                className="w-full lg:w-auto"
              >
                <Save aria-hidden="true" />
                {messages.adminManagers.save}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className={cn("flex flex-col gap-3", mobileDetail && "hidden lg:flex")}>
          <div className="flex flex-col gap-1">
            <Label htmlFor="manager-search">{messages.adminManagers.searchPlaceholder}</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
              />
              <Input
                id="manager-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={messages.adminManagers.searchPlaceholder}
                className="pl-9"
                type="search"
              />
            </div>
          </div>

          {loading ? (
            <ManagersSkeleton />
          ) : managers.length === 0 ? (
            <EmptyState
              icon={<UserCog aria-hidden="true" />}
              title={messages.adminManagers.emptyTitle}
              description={messages.adminManagers.emptyHint}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {managers.map((manager) => (
                <li key={manager.id}>
                  <button
                    type="button"
                    onClick={() => void openManager(manager.id)}
                    aria-current={selectedId === manager.id ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 w-full flex-col gap-1 rounded-card border px-4 py-3 text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                      selectedId === manager.id
                        ? "border-primary bg-primary-soft"
                        : "border-border bg-bg hover:bg-surface",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-text">{manager.name}</span>
                      {!manager.isActive ? (
                        <Badge variant="danger">{messages.adminManagers.inactiveBadge}</Badge>
                      ) : null}
                    </span>
                    <span lang="en" className="truncate font-latin text-caption text-text-muted">
                      {manager.email}
                    </span>
                    <span className="text-caption text-text-muted tabular-nums">
                      {formatNumberBn(manager.departmentIds.length)} ·{" "}
                      {formatNumberBn(manager.uploadedCount)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={cn("flex-col gap-3", mobileDetail ? "flex" : "hidden lg:flex")}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start lg:hidden"
            onClick={() => setMobileDetail(false)}
          >
            <ArrowLeft aria-hidden="true" />
            {messages.adminManagers.backToList}
          </Button>
          {detailPanel}
        </div>
      </div>
    </div>
  );
}

export function ManagersSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
