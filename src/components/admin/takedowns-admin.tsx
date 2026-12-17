"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Flag, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { DataTable } from "@/components/shared/data-table";
import type { ColumnDef } from "@tanstack/react-table";
import { getJson, postJson } from "@/lib/api-client";
import { formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";

const PAGE_SIZE = 20;

type TakedownStatus = "open" | "resolved" | "rejected";

interface TakedownRow {
  id: string;
  status: TakedownStatus;
  reason: string;
  reporterName: string | null;
  reporterEmail: string;
  createdAt: string;
  resolvedAt: string | null;
  questionId: string | null;
  questionSlug: string | null;
  resolvedByName: string | null;
}

interface TakedownResult {
  rows: TakedownRow[];
  total: number;
  page: number;
  pageSize: number;
}

function StatusBadge({ status }: { status: TakedownStatus }) {
  if (status === "resolved") {
    return <Badge variant="primary">{messages.adminTakedowns.statusResolved}</Badge>;
  }
  if (status === "rejected") {
    return <Badge variant="neutral">{messages.adminTakedowns.statusRejected}</Badge>;
  }
  return <Badge variant="warning">{messages.adminTakedowns.statusOpen}</Badge>;
}

export function TakedownsAdmin() {
  const [rows, setRows] = useState<TakedownRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    const result = await getJson<TakedownResult>(`/api/v1/admin/takedown-requests?${params}`);
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setRows(result.data.rows);
    setTotal(result.data.total);
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!cancelled) await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const act = async (id: string, action: "resolve" | "reject") => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    const result = await postJson<{ id: string; status: string }>(
      `/api/v1/admin/takedown-requests/${id}/${action}`,
      {},
    );
    setBusyId(null);
    if (!result.ok) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setNotice(
      action === "resolve"
        ? messages.adminTakedowns.resolveDone
        : messages.adminTakedowns.rejectDone,
    );
    await load();
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const columns = useMemo<ColumnDef<TakedownRow>[]>(
    () => [
      {
        id: "reporter",
        header: messages.adminTakedowns.reporter,
        accessorFn: (row) => `${row.reporterName ?? ""} ${row.reporterEmail}`,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-text">{row.original.reporterName ?? "—"}</span>
            <span className="text-caption text-text-muted" lang="en">
              {row.original.reporterEmail}
            </span>
            <StatusBadge status={row.original.status} />
          </div>
        ),
      },
      {
        accessorKey: "reason",
        header: messages.adminTakedowns.reason,
        cell: ({ row }) => (
          <p className="whitespace-pre-wrap text-small text-text">{row.original.reason}</p>
        ),
      },
      {
        id: "question",
        header: messages.adminTakedowns.question,
        cell: ({ row }) =>
          row.original.questionSlug ? (
            <Link
              href={`/question/${row.original.questionSlug}`}
              className="text-primary hover:underline"
              lang="en"
            >
              {row.original.questionSlug}
            </Link>
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        accessorKey: "createdAt",
        header: messages.adminTakedowns.date,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-caption text-text-muted">
            {formatDateBn(new Date(row.original.createdAt))}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const r = row.original;
          if (r.status === "open") {
            return (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={busyId === r.id}
                  onClick={() => void act(r.id, "resolve")}
                >
                  <Check aria-hidden="true" />
                  {messages.adminTakedowns.resolve}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busyId === r.id}
                  onClick={() => void act(r.id, "reject")}
                >
                  <X aria-hidden="true" />
                  {messages.adminTakedowns.reject}
                </Button>
              </div>
            );
          }
          if (r.resolvedAt) {
            return (
              <p className="text-caption text-text-muted">
                {r.resolvedByName ? `${r.resolvedByName} · ` : ""}
                {formatDateBn(new Date(r.resolvedAt))}
              </p>
            );
          }
          return null;
        },
      },
    ],
    [busyId],
  );

  const mobileCard = (row: TakedownRow) => (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-3 px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-text">{row.reporterName ?? "—"}</p>
            <p className="text-caption text-text-muted" lang="en">
              {row.reporterEmail}
            </p>
            <div className="mt-1">
              <StatusBadge status={row.status} />
            </div>
          </div>
          <span className="whitespace-nowrap text-caption text-text-muted">
            {formatDateBn(new Date(row.createdAt))}
          </span>
        </div>

        <p className="whitespace-pre-wrap text-small text-text">{row.reason}</p>

        <div className="flex flex-wrap items-center gap-2 text-caption">
          <span className="text-text-muted">{messages.adminTakedowns.question}:</span>
          {row.questionSlug ? (
            <Link href={`/question/${row.questionSlug}`} className="text-primary hover:underline" lang="en">
              {row.questionSlug}
            </Link>
          ) : (
            <span className="text-text-muted">—</span>
          )}
        </div>

        {row.status === "open" ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={busyId === row.id} onClick={() => void act(row.id, "resolve")}>
              <Check aria-hidden="true" />
              {messages.adminTakedowns.resolve}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busyId === row.id}
              onClick={() => void act(row.id, "reject")}
            >
              <X aria-hidden="true" />
              {messages.adminTakedowns.reject}
            </Button>
          </div>
        ) : row.resolvedAt ? (
          <p className="text-caption text-text-muted">
            {row.resolvedByName ? `${row.resolvedByName} · ` : ""}
            {formatDateBn(new Date(row.resolvedAt))}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-small text-success">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <TakedownsSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Flag aria-hidden="true" />}
          title={messages.adminTakedowns.emptyTitle}
          description={messages.adminTakedowns.emptyHint}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            mobileCard={mobileCard}
            emptyState={
              <EmptyState
                icon={<Flag aria-hidden="true" />}
                title={messages.adminTakedowns.emptyTitle}
                description={messages.adminTakedowns.emptyHint}
              />
            }
          />

          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {messages.pagination.previous}
            </Button>
            <span className="text-caption text-text-muted">
              {page} / {totalPages}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {messages.pagination.next}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export function TakedownsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}