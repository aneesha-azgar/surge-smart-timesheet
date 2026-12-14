import { FolderKanban } from "lucide-react";
import type { ProjectWeekRow } from "@/lib/domain/timesheet";
import type { ProjectRef } from "@/lib/queries/views";
import { formatHours, percent } from "@/lib/domain/format";
import { Card, CardHeader } from "@/components/ui/Card";

/** Surge colours only, in order: red, maroon, light red, ink, grey. */
const COLOURS = [
  "var(--color-chart-accent)",
  "var(--color-link)",
  "var(--color-chart-accent-soft)",
  "var(--color-chart-ink)",
  "var(--color-chart-plan)",
];
const SIZE = 140;
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Donut of this week's hours split by project. */
export function ProjectSplitCard({ rows, projects }: { rows: ProjectWeekRow[]; projects: ProjectRef[] }) {
  const slices = rows
    .filter((r) => r.total > 0)
    .map((r, i) => ({
      id: r.projectId,
      name: projects.find((p) => p.id === r.projectId)?.name ?? "Other",
      minutes: r.total,
      colour: COLOURS[i % COLOURS.length],
    }));
  const total = slices.reduce((sum, s) => sum + s.minutes, 0);
  const sliceLength = (minutes: number) => (total > 0 ? (minutes / total) * CIRCUMFERENCE : 0);
  const arcs = slices.map((s, i) => ({
    ...s,
    length: sliceLength(s.minutes),
    offset: slices.slice(0, i).reduce((sum, before) => sum + sliceLength(before.minutes), 0),
  }));

  return (
    <Card aria-labelledby="project-split-title">
      <CardHeader id="project-split-title" icon={<FolderKanban className="size-4" />} title="Hours by project" description="This week" />
      {total === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">No time logged this week yet.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-5 p-5 pt-4">
          <svg
            role="img"
            aria-label={slices.map((s) => `${s.name} ${formatHours(s.minutes)}`).join(", ")}
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="shrink-0"
          >
            <mask id="project-split-reveal">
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
            <g mask="url(#project-split-reveal)">
              {arcs.map((a) => (
                <circle
                  key={a.id}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={a.colour}
                  strokeWidth={STROKE}
                  strokeDasharray={`${Math.max(a.length - 2, 0)} ${CIRCUMFERENCE}`}
                  strokeDashoffset={-a.offset}
                  transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                />
              ))}
            </g>
            <text x="50%" y="50%" textAnchor="middle" className="fill-heading font-display text-2xl font-bold">
              {formatHours(total)}
            </text>
            <text x="50%" y="50%" dy="20" textAnchor="middle" className="fill-muted-foreground text-xs">
              this week
            </text>
          </svg>
          <ul className="flex min-w-0 flex-1 flex-col gap-2.5">
            {slices.map((s) => (
              <li key={s.id} className="flex items-start gap-2">
                <span className="mt-1 size-2.5 shrink-0 rounded-xs" style={{ background: s.colour }} aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-heading">{s.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatHours(s.minutes)} · {percent(s.minutes, total)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}