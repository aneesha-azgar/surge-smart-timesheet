"use client";

import { ChartColumn, Check, Info, TriangleExclamationPoint } from "lucide-react";
import type { ProjectProgressView } from "@/lib/queries/views";
import type { ProgressState } from "@/lib/domain/projects";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { ProjectLabel } from "@/components/ui/Identity";
import { StatusBadge } from "@/components/ui/StatusBadge";

const STATE: Record<ProgressState, { label: string; tone: "success" | "info" | "warning"; icon: typeof Check }> = {
  on_track: { label: "Within plan", tone: "success", icon: Check },
  // Deliberately "info", not a warning: low recorded hours are not evidence of low effort.
  below_plan: { label: "Below plan", tone: "info", icon: Info },
  above_plan: { label: "Above plan", tone: "warning", icon: TriangleExclamationPoint },
};

const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

/**
 * Bullet chart: a single 12px recorded bar (4px rounded data end, square at
 * the baseline) against a 2px planned-to-date marker. One axis, one scale
 * per project row; the numbers beside it are the table view.
 */
export function ProjectHoursChart({ projects }: { projects: ProjectProgressView[] }) {
  return (
    <Card aria-labelledby="project-progress-title">
      <CardHeader
        id="project-progress-title"
        icon={<ChartColumn className="size-4" />}
        title="Project progress and workload"
        description="Recorded hours come from submitted timesheets only. Drafts stay private until employees submit them."
      />
      <div className="px-5 pt-4">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-foreground" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-r-[3px] bg-chart-ink" aria-hidden /> Recorded to date
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-ink-soft" aria-hidden /> Planned to date
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-[3px] bg-chart-track" aria-hidden /> Remaining budget
          </li>
        </ul>
      </div>
      {projects.length === 0 ? (
        <EmptyState icon={<ChartColumn className="size-5" />} title="No projects to show" description="You are not managing any projects yet." />
      ) : (
        <ul className="divide-y divide-border px-5 pb-2">
          {projects.map((p) => {
            const scale = Math.max(p.budgetHours, p.recordedHours, p.plannedToDateHours) || 1;
            const recordedPct = (p.recordedHours / scale) * 100;
            const plannedPct = (p.plannedToDateHours / scale) * 100;
            const state = STATE[p.state];
            return (
              <li key={p.id} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <ProjectLabel project={p} showCode className="text-sm font-medium text-heading" />
                    <p className="mt-0.5 text-xs text-foreground">
                      {p.client} · {p.teamSize} people · {p.weeklyAllocatedHours}h allocated per week
                    </p>
                  </div>
                  <StatusBadge size="sm" tone={state.tone} icon={state.icon} label={`${state.label} · ${p.utilisation}%`} />
                </div>

                <div
                  role="img"
                  aria-label={`${p.name}: ${number.format(p.recordedHours)} hours recorded against ${number.format(p.plannedToDateHours)} planned to date, budget ${number.format(p.budgetHours)} hours.`}
                  className="relative mt-3 h-6"
                >
                  <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-[4px] bg-chart-track" />
                  <div
                    className="surge-bar absolute top-1/2 left-0 h-3 -translate-y-1/2 rounded-r-[4px] bg-chart-ink transition-[width] duration-700 ease-[var(--ease-out-soft)]"
                    style={{ width: `${Math.min(100, recordedPct)}%` }}
                  />
                  <div
                    className="absolute top-0 h-6 w-0.5 -translate-x-1/2 rounded-pill bg-ink-soft ring-2 ring-card"
                    style={{ left: `${Math.min(100, plannedPct)}%` }}
                  />
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-foreground">Recorded</dt>
                    <dd className="font-medium text-heading">{number.format(p.recordedHours)}h</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground">Planned to date</dt>
                    <dd className="font-medium text-heading">{number.format(p.plannedToDateHours)}h</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground">Budget</dt>
                    <dd className="font-medium text-heading">{number.format(p.budgetHours)}h</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground">Remaining</dt>
                    <dd className="font-medium text-heading">{number.format(p.remainingBudgetHours)}h</dd>
                  </div>
                </dl>
                {p.state !== "on_track" && <p className="mt-2 text-xs text-foreground">{p.note}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
