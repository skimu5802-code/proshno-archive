"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ExpandedState,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  emptyState?: React.ReactNode;
  mobileCard?: (row: TData) => React.ReactNode;
  className?: string;
  initialSorting?: SortingState;
  renderExpanded?: (row: TData) => React.ReactNode;
  getRowId?: (row: TData) => string;
}

export function DataTable<TData>({
  columns,
  data,
  emptyState,
  mobileCard,
  className,
  initialSorting,
  renderExpanded,
  getRowId,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting ?? []);
  const [expanded, setExpanded] = React.useState<ExpandedState>({});

  const toggleExpanded = React.useCallback((id: string) => {
    setExpanded((prev) => {
      const next: Record<string, boolean> =
        typeof prev === "object" && prev !== null ? { ...prev } : {};
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return next;
    });
  }, []);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, expanded },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId,
    meta: { expanded, toggleExpanded },
  });

  const rows = table.getRowModel().rows;

  return (
    <div className={cn("w-full", className)}>
      {mobileCard ? (
        <div className="flex flex-col gap-3 md:hidden">
          {rows.length === 0
            ? emptyState
            : rows.map((row) => (
                <React.Fragment key={row.id}>{mobileCard(row.original)}</React.Fragment>
              ))}
        </div>
      ) : null}

      <div className={cn("hidden overflow-x-auto rounded-card border border-border md:block")}>
        <table className="w-full text-small">
          <thead className="bg-surface text-text-muted">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className="px-3 py-2 text-left font-medium"
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : "none"
                      }
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 transition-colors hover:text-text focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === "asc" ? (
                            <ArrowUp aria-hidden="true" className="size-3.5" />
                          ) : sorted === "desc" ? (
                            <ArrowDown aria-hidden="true" className="size-3.5" />
                          ) : (
                            <ArrowUpDown aria-hidden="true" className="size-3.5 opacity-50" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center">
                  {emptyState}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <React.Fragment key={row.id}>
                  <tr className="border-b border-border transition-colors hover:bg-surface">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-2 align-top">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                  {renderExpanded && typeof expanded === "object" && expanded[row.id] ? (
                    <tr className="border-b border-border bg-surface">
                      <td colSpan={columns.length} className="px-3 py-3">
                        {renderExpanded(row.original)}
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}