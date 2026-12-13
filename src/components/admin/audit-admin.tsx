"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, ScrollText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { getJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";

const PAGE_SIZE = 20;

interface AuditRow {
  id: string;
  actorId: string | null;
  actor: { id: string; name: string; role: string } | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeData: unknown;
  afterData: unknown;
  ipPrefix: string | null;
  createdAt: string;
}

interface AuditResult {
  rows: AuditRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface AuditFilters {
  actors: { id: string; name: string; role: string }[];
  actions: string[];
  entityTypes: string[];
}

function roleLabel(role: string): string {
  if (role === "super_admin") return messages.adminRoles.super_admin;
  if (role === "content_manager") return messages.adminRoles.content_manager;
  return messages.adminRoles.student;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

function DiffView({ before, after }: { before: unknown; after: unknown }) {
  if (!isRecord(before) && !isRecord(after)) {
    if (before === after) {
      return <p className="text-caption text-text-muted">{messages.adminAudit.noChanges}</p>;
    }
    return (
      <div className="flex flex-col gap-1 text-caption">
        <p>
          <span className="font-medium text-danger">{messages.adminAudit.before}: </span>
          <span className="bg-danger-soft px-1">{formatValue(before)}</span>
        </p>
        <p>
          <span className="font-medium text-success">{messages.adminAudit.after}: </span>
          <span className="bg-success-soft px-1">{formatValue(after)}</span>
        </p>
      </div>
    );
  }

  const beforeRecord = isRecord(before) ? before : {};
  const afterRecord = isRecord(after) ? after : {};
  const keys = [...new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)])];
  const changed = keys.filter(
    (key) => formatValue(beforeRecord[key]) !== formatValue(afterRecord[key]),
  );

  if (changed.length === 0) {
    return <p className="text-caption text-text-muted">{messages.adminAudit.noChanges}</p>;
  }

  return (
    <div className="flex flex-col gap-1 text-caption">
      {changed.map((key) => (
        <div key={key} className="flex flex-col gap-0.5">
          <p lang="en" className="font-latin font-medium text-text">
            {key}
          </p>
          <p>
            <span className="font-medium text-danger">{messages.adminAudit.before}: </span>
            <span className="bg-danger-soft px-1">{formatValue(beforeRecord[key])}</span>
          </p>
          <p>
            <span className="font-medium text-success">{messages.adminAudit.after}: </span>
            <span className="bg-success-soft px-1">{formatValue(afterRecord[key])}</span>
          </p>
        </div>
      ))}
    </div>
  );
}

export function AuditAdmin() {
  const searchParams = useSearchParams();
  const remountKey = [
    searchParams.get("actorId") ?? "",
    searchParams.get("action") ?? "",
    searchParams.get("entityType") ?? "",
    searchParams.get("from") ?? "",
    searchParams.get("to") ?? "",
    searchParams.get("page") ?? "1",
  ].join("|");
  return <AuditAdminInner key={remountKey} />;
}

function AuditAdminInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actorId = searchParams.get("actorId") ?? "";
  const action = searchParams.get("action") ?? "";
  const entityType = searchParams.get("entityType") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [rows, setRows] = useState<AuditRow[]>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<AuditFilters>({
    actors: [],
    actions: [],
    entityTypes: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const buildHref = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(nextPage));
      return `${pathname}?${params.toString()}`;
    },
    [pathname, searchParams],
  );

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  const clearFilters = useCallback(() => {
    router.push(pathname);
  }, [pathname, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (actorId) params.set("actorId", actorId);
    if (action) params.set("action", action);
    if (entityType) params.set("entityType", entityType);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    const [result, filtersResult] = await Promise.all([
      getJson<AuditResult>(`/api/v1/admin/audit?${params.toString()}`),
      getJson<AuditFilters>("/api/v1/admin/audit/filters"),
    ]);
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setRows(result.data.rows);
    setTotal(result.data.total);
    if (filtersResult.ok && filtersResult.data) {
      setFilters(filtersResult.data);
    }
  }, [actorId, action, entityType, from, to, page]);

  // Initial fetch on mount (remount covers filter/page changes via key above).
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

  const toggleExpanded = (id: string): void => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(actorId || action || entityType || from || to);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-h3 font-semibold text-text">{messages.adminAudit.title}</h3>
        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            {messages.adminAudit.clearFilters}
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-1">
          <Label htmlFor="audit-actor">{messages.adminAudit.actor}</Label>
          <Select
            value={actorId || "all"}
            onValueChange={(v) => updateParam("actorId", v === "all" ? "" : v)}
          >
            <SelectTrigger id="audit-actor" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminAudit.actorAll}</SelectItem>
              {filters.actors.map((actor) => (
                <SelectItem key={actor.id} value={actor.id}>
                  {actor.name} · {roleLabel(actor.role)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="audit-action">{messages.adminAudit.action}</Label>
          <Select
            value={action || "all"}
            onValueChange={(v) => updateParam("action", v === "all" ? "" : v)}
          >
            <SelectTrigger id="audit-action" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminAudit.actionAll}</SelectItem>
              {filters.actions.map((value) => (
                <SelectItem key={value} value={value}>
                  <span lang="en" className="font-latin">
                    {value}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="audit-entity">{messages.adminAudit.entity}</Label>
          <Select
            value={entityType || "all"}
            onValueChange={(v) => updateParam("entityType", v === "all" ? "" : v)}
          >
            <SelectTrigger id="audit-entity" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminAudit.entityAll}</SelectItem>
              {filters.entityTypes.map((value) => (
                <SelectItem key={value} value={value}>
                  <span lang="en" className="font-latin">
                    {value}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="audit-from">{messages.adminAudit.from}</Label>
          <Input
            id="audit-from"
            type="date"
            lang="en"
            value={from}
            onChange={(e) => updateParam("from", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="audit-to">{messages.adminAudit.to}</Label>
          <Input
            id="audit-to"
            type="date"
            lang="en"
            value={to}
            onChange={(e) => updateParam("to", e.target.value)}
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <AuditSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<ScrollText aria-hidden="true" />}
          title={messages.adminAudit.emptyTitle}
          description={messages.adminAudit.emptyHint}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminAudit.time}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminAudit.actor}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminAudit.action}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminAudit.entity}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminAudit.ip}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{messages.adminAudit.expand}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <>
                    <tr key={row.id} className="border-b border-border hover:bg-surface">
                      <td className="px-4 py-3 whitespace-nowrap text-text-muted">
                        {formatDateBn(new Date(row.createdAt))}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-text">
                          {row.actor?.name ?? messages.adminAudit.system}
                        </span>
                        {row.actor ? (
                          <span className="block text-caption text-text-muted">
                            {roleLabel(row.actor.role)}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">
                          <span lang="en" className="font-latin">
                            {row.action}
                          </span>
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span lang="en" className="font-latin text-text-muted">
                          {row.entityType}#{row.entityId}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span lang="en" className="font-latin tabular-nums text-text-muted">
                          {row.ipPrefix ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleExpanded(row.id)}
                          aria-expanded={expanded.has(row.id)}
                          aria-label={
                            expanded.has(row.id)
                              ? messages.adminAudit.collapse
                              : messages.adminAudit.expand
                          }
                        >
                          {expanded.has(row.id) ? (
                            <ChevronUp aria-hidden="true" />
                          ) : (
                            <ChevronDown aria-hidden="true" />
                          )}
                        </Button>
                      </td>
                    </tr>
                    {expanded.has(row.id) ? (
                      <tr key={`${row.id}-diff`} className="border-b border-border bg-surface">
                        <td colSpan={6} className="px-4 py-3">
                          <DiffView before={row.beforeData} after={row.afterData} />
                        </td>
                      </tr>
                    ) : null}
                  </>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <Card className="py-0">
                  <CardContent className="flex flex-col gap-2 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-text">
                          {row.actor?.name ?? messages.adminAudit.system}
                        </p>
                        <p className="text-caption text-text-muted">
                          {formatDateBn(new Date(row.createdAt))}
                          {row.actor ? ` · ${roleLabel(row.actor.role)}` : ""}
                        </p>
                      </div>
                      <Badge variant="neutral">
                        <span lang="en" className="font-latin">
                          {row.action}
                        </span>
                      </Badge>
                    </div>
                    <p lang="en" className="font-latin text-caption text-text-muted">
                      {row.entityType}#{row.entityId}
                      {row.ipPrefix ? ` · ${row.ipPrefix}` : ""}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="self-start"
                      onClick={() => toggleExpanded(row.id)}
                      aria-expanded={expanded.has(row.id)}
                    >
                      {expanded.has(row.id) ? (
                        <ChevronUp aria-hidden="true" />
                      ) : (
                        <ChevronDown aria-hidden="true" />
                      )}
                      {expanded.has(row.id)
                        ? messages.adminAudit.collapse
                        : messages.adminAudit.expand}
                    </Button>
                    {expanded.has(row.id) ? (
                      <DiffView before={row.beforeData} after={row.afterData} />
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}
    </div>
  );
}

export function AuditSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
