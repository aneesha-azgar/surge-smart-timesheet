import { ClipboardCheck } from "lucide-react";
import type { DepartmentTimesheetRow } from "@/lib/queries/department";
import { firstName } from "@/lib/domain/format";
import { Card, CardHeader } from "@/components/ui/Card";

/** The three groups the donut shows, and which timesheet statuses belong to each. */
const GROUPS = [
  { label: "Approved", color: "var(--color-chart-ink)", codes: ["approved"] },
  { label: "With PMs", color: "var(--color-chart-accent-soft)", codes: ["submitted"] },
  { label: "Not submitted", color: "var(--color-chart-accent)", codes: ["draft", "not_started", "changes_requested"] },
] as const;

const SIZE = 140;
const STROKE = 18;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Donut of where each timesheet is for the review week, with who is in each group. */
export function StatusDonut({
  rows,
  weekLabel,
  waitingLabel = "With PMs",
}: {
  rows: Pick<DepartmentTimesheetRow, "name" | "statusCode">[];
  weekLabel: string;
  /** What to call the "submitted, waiting for review" group, e.g. "Waiting on you" for a project manager. */
  waitingLabel?: string;
}) {
  const total = rows.length || 1;
  const groups = GROUPS.map((g) => {
    const people = rows.filter((r) => (g.codes as readonly string[]).includes(r.statusCode));
    const label = g.label === "With PMs" ? waitingLabel : g.label;
    return { ...g, label, count: people.length, names: people.map((p) => firstName(p.name)) };
  });
  const submittedPct = Math.round(((groups[0].count + groups[1].count) / total) * 100);

  const sliceLength = (count: number) => (count / total) * CIRCUMFERENCE;
  const arcs = groups.map((g, i) => ({
    color: g.color,
    length: sliceLength(g.count),
    // Each slice starts where all the slices before it end.
    offset: groups.slice(0, i).reduce((sum, before) => sum + sliceLength(before.count), 0),
  }));

  return (
    <Card aria-labelledby="dept-status-title">
      <CardHeader id="dept-status-title" icon={<ClipboardCheck className="size-4" />} title="Timesheet status" description={`Week of ${weekLabel}`} />
      <div className="flex flex-wrap items-center gap-5 p-5 pt-4">
        <svg
          role="img"
          aria-label={groups.map((g) => `${g.count} ${g.label.toLowerCase()}`).join(", ")}
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="shrink-0"
        >
          {/* The mask is a white ring that draws itself clockwise; slices show only where it has been drawn. */}
          <mask id="dept-donut-reveal">
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="white"
              strokeWidth={STROKE + 2}
              pathLength={1}
              strokeDasharray="1 1"
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              className="motion-safe:animate-draw-donut"
            />
          </mask>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--color-chart-track)" strokeWidth={STROKE} />
          <g mask="url(#dept-donut-reveal)">
          {arcs.map((a) =>
            a.length > 0 ? (
              <circle
                key={a.color}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={a.color}
                strokeWidth={STROKE}
                strokeDasharray={`${Math.max(a.length - 2, 0)} ${CIRCUMFERENCE}`}
                strokeDashoffset={-a.offset}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            ) : null,
          )}
          </g>
          <text x="50%" y="50%" textAnchor="middle" className="fill-heading font-display text-2xl font-bold motion-safe:animate-fade-in">
            {submittedPct}%
          </text>
          <text x="50%" y="50%" dy="20" textAnchor="middle" className="fill-muted-foreground text-xs">
            submitted
          </text>
        </svg>
        <ul className="flex flex-col gap-2.5">
          {groups.map((g) => (
            <li key={g.label} className="flex items-start gap-2">
              <span className="mt-1 size-2.5 shrink-0 rounded-xs" style={{ background: g.color }} aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-heading">
                  {g.label} · {g.count}
                </span>
                <span className="block text-xs text-muted-foreground">{g.names.join(", ") || "No one"}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}