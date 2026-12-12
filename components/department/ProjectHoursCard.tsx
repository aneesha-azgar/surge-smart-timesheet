import { ChartColumn } from "lucide-react";
import type { ProjectProgressView } from "@/lib/queries/views";
import { Card, CardHeader } from "@/components/ui/Card";

const hours = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

/** Compact red bars: hours logged on each project against the plan to date. */
export function ProjectHoursCard({ projects }: { projects: ProjectProgressView[] }) {
  // One scale for every row, so the bars can be compared with each other.
  const scale = Math.max(1, ...projects.flatMap((p) => [p.recordedHours, p.plannedToDateHours]));

  return (
    <Card aria-labelledby="dept-projects-title">
      <CardHeader id="dept-projects-title" icon={<ChartColumn className="size-4" />} title="Project hours" description="Logged vs planned to date" />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-5 pt-3 text-xs text-muted-foreground" aria-label="Legend">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-[3px] bg-chart-accent" aria-hidden /> Logged
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-chart-ink" aria-hidden /> Planned
        </li>
      </ul>
      {projects.length === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">Your departments don&apos;t own any projects yet.</p>
      ) : (
        <ul className="flex flex-col gap-4 p-5 pt-4">
          {projects.map((p, index) => {
            const over = p.recordedHours > p.plannedToDateHours;
            return (
              <li key={p.id} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="font-medium text-heading">{p.name}</span>
                  <span>
                    <b className="text-heading">{hours.format(p.recordedHours)}h</b>{" "}
                    <span className="text-muted-foreground">/ {hours.format(p.plannedToDateHours)}h</span>{" "}
                    <span className={over ? "font-semibold text-link" : "text-muted-foreground"}>{p.utilisation}%</span>
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${p.name}: ${hours.format(p.recordedHours)} hours logged, ${hours.format(p.plannedToDateHours)} planned`}
                  className="relative h-2.5 rounded-[5px] bg-chart-track"
                >
                  <div
                    className="h-2.5 origin-left rounded-[5px] bg-chart-accent motion-safe:animate-grow-x"
                    style={{ width: `${(p.recordedHours / scale) * 100}%`, animationDelay: `${150 + index * 120}ms` }}
                  />
                  <div
                    className="absolute -top-[3px] h-4 w-0.5 bg-chart-ink motion-safe:animate-fade-in"
                    style={{ left: `${(p.plannedToDateHours / scale) * 100}%`, animationDelay: `${600 + index * 120}ms` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}