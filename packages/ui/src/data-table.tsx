"use client";
import { columnVisibilityFeature, createColumnHelper, rowSelectionFeature, tableFeatures, useTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo, type MouseEvent, type ReactNode } from "react";
import { cn } from "./cn";
import { Checkbox, Skeleton } from "./primitives";

export type DataRow = Record<string, unknown> & { _id: string };
export interface DataColumn { key: string; label: string; sortable?: boolean; align?: "end"; render: (row: DataRow) => ReactNode; title?: (row: DataRow) => string | undefined }
export type Selection = Record<string, true>;
const features = tableFeatures({ columnVisibilityFeature, rowSelectionFeature });
const helper = createColumnHelper<typeof features, DataRow>();
const CELL = "border-b px-3 text-start align-middle";
/** Pinned cells need a solid colour of their own, so the row's colour lives in a variable that every cell can use. */
const ROW = "[--row:var(--card)] hover:[--row:color-mix(in_srgb,var(--elevated)_55%,var(--card))]";
const HEAD = "bg-[color-mix(in_srgb,var(--elevated)_55%,var(--card))]";

/**
 * Server-driven table: the API sorts, filters and pages, so this works the same for ten rows or ten million.
 * The headings stay in view while it scrolls down, the first column and the actions while it scrolls sideways.
 */
export function DataTable({ columns, rows, hidden, sort, onSort, selected, onSelect, onOpen, rowMenu, loading, caption, className }: {
  columns: DataColumn[]; rows: DataRow[]; hidden: Record<string, boolean>; sort: string; onSort: (s: string) => void; selected?: Selection; onSelect?: (s: Selection) => void;
  onOpen?: (row: DataRow) => void; rowMenu?: (row: DataRow) => ReactNode; loading?: boolean; caption: string; className?: string;
}) {
  const defs = useMemo(() => helper.columns(columns.map((c) => helper.accessor((r) => r[c.key], { id: c.key, header: c.label, cell: ({ row }) => c.render(row.original) }))), [columns]);
  const visibility = useMemo(() => Object.fromEntries(columns.map((c) => [c.key, !hidden[c.key]])), [columns, hidden]);
  const selection = selected ?? EMPTY;
  const table = useTable({ features, columns: defs, data: rows, getRowId: (r) => r._id, state: { columnVisibility: visibility, rowSelection: selection }, onRowSelectionChange: (u) => onSelect?.(typeof u === "function" ? u(selection) : u) });
  const visible = table.getVisibleLeafColumns();
  const all = rows.length > 0 && rows.every((r) => selection[r._id]);
  const some = rows.some((r) => selection[r._id]);
  const pin = onSelect ? "start-10" : "start-0";
  /** A click anywhere on the row opens it. The button in the first column does the same from the keyboard. */
  const click = (e: MouseEvent<HTMLTableRowElement>, row: DataRow) => {
    const t = e.target as Element;
    if (!onOpen || !e.currentTarget.contains(t) || t.closest("button,a,input,label") || getSelection()?.toString()) return;
    onOpen(row);
  };
  return (
    <div className={cn("relative overflow-auto scroll-ps-48 scroll-pe-14 scroll-pt-10", className)} tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-20"><tr className="text-xs text-muted">
          {onSelect && <th className={cn(CELL, HEAD, "sticky start-0 z-10 w-10 px-2.5")}><Checkbox aria-label="Select all rows on this page" checked={all ? true : some ? "indeterminate" : false} onCheckedChange={() => onSelect(all ? {} : Object.fromEntries(rows.map((r) => [r._id, true as const])))} /></th>}
          {visible.map((col, i) => {
            const c = columns.find((x) => x.key === col.id)!;
            const dir = sort === c.key ? "ascending" : sort === `-${c.key}` ? "descending" : "none";
            const I = dir === "ascending" ? ArrowUp : dir === "descending" ? ArrowDown : ChevronsUpDown;
            return <th key={c.key} scope="col" aria-sort={c.sortable ? dir : undefined} className={cn(CELL, HEAD, "h-9 whitespace-nowrap font-medium", c.align === "end" && "text-end", i === 0 && cn("sticky z-10", pin))}>{c.sortable ? <button type="button" onClick={() => onSort(dir === "descending" ? c.key : `-${c.key}`)} className={cn("group inline-flex min-h-6 items-center gap-1 rounded-sm hover:text-ink", dir !== "none" && "text-ink")}>{c.label}<I className={cn("size-3.5", dir === "none" && "opacity-45 group-hover:opacity-100")} aria-hidden /></button> : c.label}</th>;
          })}
          {rowMenu && <th className={cn(CELL, HEAD, "sticky end-0 z-10 w-11 px-1.5")}><span className="sr-only">Actions</span></th>}
        </tr></thead>
        <tbody className="[&>tr:last-child>td]:border-b-0">
          {loading && !rows.length ? Array.from({ length: 8 }, (_, i) => <tr key={i}>{[...(onSelect ? [0] : []), ...visible, ...(rowMenu ? [0] : [])].map((_, j) => <td key={j} className={cn(CELL, "h-10")}><Skeleton className="h-4 w-full max-w-28" /></td>)}</tr>)
            : table.getRowModel().rows.map((row) => (
              <tr key={row.id} onClick={(e) => click(e, row.original)} className={cn(ROW, "bg-(--row)", onOpen && "cursor-pointer", loading && "opacity-60", selection[row.id] && "[--row:color-mix(in_srgb,var(--accent)_9%,var(--card))]")}>
                {onSelect && <td className={cn(CELL, "sticky start-0 z-10 w-10 bg-(--row) px-2.5")}><Checkbox aria-label="Select row" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(v === true)} /></td>}
                {row.getVisibleCells().map((x, i) => { const c = columns.find((y) => y.key === x.column.id)!; return <td key={x.id} title={c.title?.(row.original)} className={cn(CELL, "h-10 max-w-72 truncate pointer-coarse:h-12", c.align === "end" && "text-end tabular", i === 0 && cn("sticky z-10 bg-(--row) max-sm:max-w-40", pin))}>{i === 0 && onOpen ? <button type="button" className="block max-w-full truncate rounded-sm text-start font-medium text-ink underline-offset-4 hover:underline pointer-coarse:min-h-11" onClick={() => onOpen(row.original)}>{c.render(row.original)}</button> : <table.FlexRender cell={x} />}</td>; })}
                {rowMenu && <td className={cn(CELL, "sticky end-0 z-10 bg-(--row) px-1.5 text-end")}>{rowMenu(row.original)}</td>}
              </tr>))}
        </tbody>
      </table>
    </div>
  );
}
const EMPTY: Selection = {};
