import type { ReactNode } from "react";
import { cn } from "./cn";

export interface DataTableColumn<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  align?: "left" | "right";
  /** Hide the column below this breakpoint so narrow screens keep the important columns. */
  hideBelow?: "md" | "lg" | "xl";
  className?: string;
}

/** Static class names, so Tailwind can see them. */
const HIDE_BELOW = { md: "hidden md:table-cell", lg: "hidden lg:table-cell", xl: "hidden xl:table-cell" } as const;

/**
 * A read-only table for lists of records (people, staffing, requests).
 *
 * - Works in Server and Client Components: columns are plain functions.
 * - The caption is read by screen readers only; give the table a visible
 *   heading too (usually the surrounding CardHeader).
 * - Body text stays ink on white. Grey (#747474) is used for the header row
 *   only, where the background is white (contrast 4.67:1).
 * - Wide tables scroll inside their card, never the page.
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  empty,
  className,
}: {
  caption: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** Rendered instead of the table when there are no rows. */
  empty?: ReactNode;
  className?: string;
}) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "px-5 py-3 text-left text-xs font-medium whitespace-nowrap text-muted-foreground",
                  column.align === "right" && "text-right",
                  column.hideBelow && HIDE_BELOW[column.hideBelow],
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    "px-5 py-3 align-top text-foreground",
                    column.align === "right" && "text-right tabular-nums",
                    column.hideBelow && HIDE_BELOW[column.hideBelow],
                    column.className,
                  )}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
