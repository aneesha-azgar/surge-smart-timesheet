import { TrendingUp } from "lucide-react";
import type { DepartmentWorkspace } from "@/lib/queries/department";
import { minutesToHours } from "@/lib/domain/format";
import { Card, CardHeader } from "@/components/ui/Card";

// Drawing area inside the SVG (the SVG stretches to the card's width).
const W = 560;
const H = 210;
const LEFT = 40;
const BOTTOM = 34;
const TOP = 24;

/** Red line of hours logged each week, against a dashed line for the plan. */
export function HoursTrendChart({
  trend,
  description = "Last 5 weeks · submitted timesheets only",
}: {
  trend: DepartmentWorkspace["trend"];
  description?: string;
}) {
  const logged = trend.map((w) => Math.round(minutesToHours(w.loggedMinutes)));
  const planned = Math.round(minutesToHours(trend.at(-1)?.expectedMinutes ?? 0));
  const yMax = Math.max(10, planned, ...logged) * 1.15;

  const x = (i: number) => LEFT + 30 + (i * (W - LEFT - 60)) / Math.max(trend.length - 1, 1);
  const y = (value: number) => TOP + (H - TOP - BOTTOM) * (1 - value / yMax);

  const points = logged.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const area = `${x(0)},${y(0)} ${points} ${x(logged.length - 1)},${y(0)}`;
  const last = logged.at(-1) ?? 0;
  const vsPlan = planned > 0 ? Math.round(((last - planned) / planned) * 100) : 0;

  return (
    <Card aria-labelledby="dept-trend-title">
      <CardHeader id="dept-trend-title" icon={<TrendingUp className="size-4" />} title="Hours: logged vs planned" description={description} />
      <div className="px-5 pt-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-chart-accent" aria-hidden /> Logged
          </li>
          <li className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-chart-ink" aria-hidden /> Planned
          </li>
        </ul>
        <svg
          role="img"
          aria-label={`Hours logged per week: ${logged.join(", ")}. Planned ${planned} hours a week.`}
          width="100%"
          viewBox={`0 0 ${W} ${H}`}
          className="mt-2"
        >
          <g className="fill-muted-foreground text-[11px]">
            {trend.map((w, i) => (
              <text key={w.weekStart} x={x(i)} y={H - 8} textAnchor="middle">
                {w.label}
              </text>
            ))}
          </g>
          <line x1={LEFT} x2={W} y1={y(0)} y2={y(0)} stroke="var(--color-chart-track)" />
          <polygon points={area} fill="var(--color-chart-accent-tint)" className="motion-safe:animate-fade-in" style={{ animationDelay: "900ms" }} />
          <line x1={LEFT} x2={W - 6} y1={y(planned)} y2={y(planned)} stroke="var(--color-chart-ink)" strokeWidth={1.5} strokeDasharray="6 5" />
          <text x={LEFT + 4} y={y(planned) - 6} textAnchor="start" className="fill-heading text-[11px]">
            Plan {planned}h
          </text>
          <polyline
            points={points}
            fill="none"
            stroke="var(--color-chart-accent)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            className="motion-safe:animate-draw-line"
          />
          {logged.map((v, i) => {
            // Put the number above the dot, unless that would hit the dashed plan line.
            const nearPlan = Math.abs(y(v) - y(planned)) < 22;
            const labelY = nearPlan && v <= planned ? y(v) + 20 : y(v) - 12;
            return (
              <g key={trend[i].weekStart}>
                <circle
                  cx={x(i)}
                  cy={y(v)}
                  r={4}
                  fill="white"
                  stroke="var(--color-chart-accent)"
                  strokeWidth={2.5}
                  className="origin-center [transform-box:fill-box] motion-safe:animate-pop-in"
                  style={{ animationDelay: `${300 + i * 300}ms` }}
                />
                <text
                  x={x(i)}
                  y={labelY}
                  textAnchor="middle"
                  className="fill-heading text-[11px] font-semibold motion-safe:animate-fade-in"
                  style={{ animationDelay: `${400 + i * 300}ms` }}
                >
                  {v}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="px-5 pb-4 text-xs text-muted-foreground">
        This week {last}h of {planned}h planned
        {planned > 0 && (
          <span className={vsPlan < 0 ? "font-semibold text-link" : ""}>
            {" "}
            · {vsPlan < 0 ? "▼" : "▲"} {Math.abs(vsPlan)}% {vsPlan < 0 ? "below" : "above"} plan
          </span>
        )}
      </p>
    </Card>
  );
}