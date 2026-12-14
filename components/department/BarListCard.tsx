import type { ReactNode } from "react";
import { Card, CardHeader } from "@/components/ui/Card";

export interface BarListRow {
  label: string;
  value: number;
  /** Small grey text under the label, e.g. "2 pending". */
  note?: string;
}

/** A simple list of red bars, longest = biggest. Used for counts (people per department, requests per connector). */
export function BarListCard({
  id,
  title,
  description,
  icon,
  rows,
  unit = "",
}: {
  id: string;
  title: string;
  description?: string;
  icon: ReactNode;
  rows: BarListRow[];
  unit?: string;
}) {
  const scale = Math.max(1, ...rows.map((r) => r.value));

  return (
    <Card aria-labelledby={id}>
      <CardHeader id={id} icon={icon} title={title} description={description} />
      {rows.length === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">Nothing to show yet.</p>
      ) : (
        <ul className="flex flex-col gap-4 p-5 pt-4">
          {rows.map((r, index) => (
            <li key={r.label} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-heading">{r.label}</span>
                  {r.note && <span className="block text-xs text-muted-foreground">{r.note}</span>}
                </span>
                <b className="text-heading">
                  {r.value}
                  {unit}
                </b>
              </div>
              <div role="img" aria-label={`${r.label}: ${r.value}${unit}`} className="h-2.5 rounded-[5px] bg-chart-track">
                <div
                  className="h-2.5 origin-left rounded-[5px] bg-chart-accent motion-safe:animate-grow-x"
                  style={{ width: `${(r.value / scale) * 100}%`, animationDelay: `${150 + index * 120}ms` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}