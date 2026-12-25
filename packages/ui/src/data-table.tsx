"use client";
import { columnVisibilityFeature, createColumnHelper, rowSelectionFeature, tableFeatures, useTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { cn } from "./cn";
import { Checkbox, Skeleton } from "./primitives";

export type DataRow = Record<string, unknown> & { _id: string };
export interface DataColumn { key: string; label: string; sortable?: boolean; align?: "end"; render: (row: DataRow) => ReactNode }
export type Selection = Record<string, true>;
const features = tableFeatures({ columnVisibilityFeature, rowSelectionFeature });
const helper = createColumnHelper<typeof features, DataRow>();

/** Server-driven table: the API sorts, filters and pages, so this works the same for ten rows or ten million. */
export function DataTable({ columns, rows, hidden, sort, onSort, selected, onSelect, onOpen, rowMenu, loading, caption }: {
  columns: DataColumn[]; rows: DataRow[]; hidden: Record<string, boolean>; sort: string; onSort: (s: string) => void; selected?: Selection; onSelect?: (s: Selection) => void;
  onOpen?: (row: DataRow) => void; rowMenu?: (row: DataRow) => ReactNode; loading?: boolean; caption: string;
}) {
  const defs = useMemo(() => helper.columns(columns.map((c) => helper.accessor((r) => r[c.key], { id: c.key, header: c.label, cell: ({ row }) => c.render(row.original) }))), [columns]);
  const visibility = useMemo(() => Object.fromEntries(columns.map((c) => [c.key, !hidden[c.key]])), [columns, hidden]);
  const selection = selected ?? EMPTY;
  const table = useTable({ features, columns: defs, data: rows, getRowId: (r) => r._id, state: { columnVisibility: visibility, rowSelection: selection }, onRowSelectionChange: (u) => onSelect?.(typeof u === "function" ? u(selection) : u) });
  const visible = table.getVisibleLeafColumns();
  const all = rows.length > 0 && rows.every((r) => selection[r._id]);
  const some = rows.some((r) => selection[r._id]);
  const cell = "border-b px-3 py-2.5 text-start align-middle";
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead><tr className="bg-elevated/60 text-[13px] text-muted">
          {onSelect && <th className={cn(cell, "w-10")}><Checkbox aria-label="Select all rows on this page" checked={all ? true : some ? "indeterminate" : false} onCheckedChange={() => onSelect(all ? {} : Object.fromEntries(rows.map((r) => [r._id, true as const])))} /></th>}
          {visible.map((col) => {
            const c = columns.find((x) => x.key === col.id)!;
            const dir = sort === c.key ? "ascending" : sort === `-${c.key}` ? "descending" : "none";
            const I = dir === "ascending" ? ArrowUp : dir === "descending" ? ArrowDown : ChevronsUpDown;
            return <th key={c.key} scope="col" aria-sort={c.sortable ? dir : undefined} className={cn(cell, "whitespace-nowrap font-medium", c.align === "end" && "text-end")}>{c.sortable ? <button type="button" onClick={() => onSort(dir === "descending" ? c.key : `-${c.key}`)} className={cn("inline-flex items-center gap-1 rounded-sm hover:text-ink", dir !== "none" && "text-ink")}>{c.label}<I className="size-3.5" aria-hidden /></button> : c.label}</th>;
          })}
          {rowMenu && <th className={cn(cell, "sticky end-0 w-12 bg-elevated")}><span className="sr-only">Actions</span></th>}
        </tr></thead>
        <tbody>
          {loading && !rows.length ? Array.from({ length: 8 }, (_, i) => <tr key={i}>{[...(onSelect ? [0] : []), ...visible, ...(rowMenu ? [0] : [])].map((_, j) => <td key={j} className={cell}><Skeleton className="h-4 w-full max-w-28" /></td>)}</tr>)
            : table.getRowModel().rows.map((row) => (
              <tr key={row.id} className={cn("transition-colors hover:bg-elevated/50", loading && "opacity-60", selection[row.id] && "bg-accent-soft")}>
                {onSelect && <td className={cell}><Checkbox aria-label="Select row" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(v === true)} /></td>}
                {row.getVisibleCells().map((x, i) => { const c = columns.find((y) => y.key === x.column.id)!; return <td key={x.id} className={cn(cell, "max-w-72 truncate", c.align === "end" && "text-end tabular")}>{i === 0 && onOpen ? <button type="button" className="max-w-full truncate rounded-sm text-start font-medium text-ink hover:text-accent hover:underline" onClick={() => onOpen(row.original)}>{c.render(row.original)}</button> : <table.FlexRender cell={x} />}</td>; })}
                {rowMenu && <td className={cn(cell, "sticky end-0 bg-card text-end")}>{rowMenu(row.original)}</td>}
              </tr>))}
        </tbody>
      </table>
    </div>
  );
}
const EMPTY: Selection = {};
