"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, RotateCcw, ScrollText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { DataTable } from "@/components/shared/data-table";
import type { ColumnDef } from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pagination } from "@/components/shared/pagination";
import { getJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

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
  const [expandedMobile, setExpandedMobile] = useState<Set<string>>(new Set());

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

  const toggleMobileExpanded = (id: string): void => {
    setExpandedMobile((prev) => {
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

  const columns: ColumnDef<AuditRow>[] = [
    {
      accessorKey: "createdAt",
      header: messages.adminAudit.time,
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-text-muted">
          {formatDateBn(new Date(row.original.createdAt))}
        </span>
      ),
    },
    {
      id: "actor",
      header: messages.adminAudit.actor,
      accessorFn: (row) => row.actor?.name ?? messages.adminAudit.system,
      cell: ({ row }) => (
        <div>
          <span className="font-medium text-text">
            {row.original.actor?.name ?? messages.adminAudit.system}
          </span>
          {row.original.actor ? (
            <span className="block text-caption text-text-muted">
              {roleLabel(row.original.actor.role)}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: "action",
      header: messages.adminAudit.action,
      cell: ({ row }) => (
        <Badge variant="neutral">
          <span lang="en" className="font-latin">
            {row.original.action}
          </span>
        </Badge>
      ),
    },
    {
      id: "entity",
      header: messages.adminAudit.entity,
      cell: ({ row }) => (
        <span lang="en" className="font-latin text-text-muted">
          {row.original.entityType}#{row.original.entityId}
        </span>
      ),
    },
    {
      id: "ip",
      header: messages.adminAudit.ip,
      cell: ({ row }) => (
        <span lang="en" className="font-latin tabular-nums text-text-muted">
          {row.original.ipPrefix ?? "—"}
        </span>
      ),
    },
    {
      id: "expand",
      header: "",
      cell: ({ table, row }) => {
        const meta = table.options.meta as
          | { expanded?: Record<string, boolean>; toggleExpanded?: (id: string) => void }
          | undefined;
        const expanded = Boolean(meta?.expanded?.[row.original.id]);
        return (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => meta?.toggleExpanded?.(row.original.id)}
            aria-expanded={expanded}
            aria-label={expanded ? messages.adminAudit.collapse : messages.adminAudit.expand}
          >
            {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          </Button>
        );
      },
    },
  ];

  const mobileCard = (row: AuditRow) => (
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
          onClick={() => toggleMobileExpanded(row.id)}
          aria-expanded={expandedMobile.has(row.id)}
        >
          {expandedMobile.has(row.id) ? (
            <ChevronUp aria-hidden="true" />
          ) : (
            <ChevronDown aria-hidden="true" />
          )}
          {expandedMobile.has(row.id) ? messages.adminAudit.collapse : messages.adminAudit.expand}
        </Button>
        {expandedMobile.has(row.id) ? (
          <div className="rounded-control bg-bg p-3">
            <DiffView before={row.beforeData} after={row.afterData} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            <RotateCcw aria-hidden="true" />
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
          <DataTable
            columns={columns}
            data={rows}
            getRowId={(row) => row.id}
            renderExpanded={(row) => <DiffView before={row.beforeData} after={row.afterData} />}
            mobileCard={mobileCard}
            emptyState={
              <EmptyState
                icon={<ScrollText aria-hidden="true" />}
                title={messages.adminAudit.emptyTitle}
                description={messages.adminAudit.emptyHint}
              />
            }
          />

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
