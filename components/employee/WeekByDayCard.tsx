import { CalendarDays } from "lucide-react";
import type { WeekSummary } from "@/lib/domain/timesheet";
import { formatWeekday } from "@/lib/domain/dates";
import { formatHoursNumber, pluralise } from "@/lib/domain/format";
import { Card, CardHeader } from "@/components/ui/Card";

/** One column per working day: hours logged (red) against what the day expects (dashed line). */
export function WeekByDayCard({ summary, today }: { summary: WeekSummary; today: string }) {
  // Weekends only show up if the person actually worked on them.
  const days = summary.days.filter((d) => !d.isWeekend || d.recordedMinutes > 0);
  const scale = Math.max(60, ...days.map((d) => Math.max(d.recordedMinutes, d.expectedMinutes)));
  const missing = days.filter((d) => d.date < today && d.expectedMinutes > 0 && d.recordedMinutes === 0).length;

  return (
    <Card aria-labelledby="week-by-day-title">
      <CardHeader id="week-by-day-title" icon={<CalendarDays className="size-4" />} title="This week by day" description="Logged vs expected" />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-5 pt-3 text-xs text-muted-foreground" aria-label="Legend">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs bg-chart-accent" aria-hidden /> Full day
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs bg-chart-accent-soft" aria-hidden /> Part day
        </li>
        <li className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-chart-ink" aria-hidden /> Expected
        </li>
      </ul>
      <div className="flex h-44 items-end gap-3 px-5 pt-4">
        {days.map((d, index) => {
          const onLeave = d.approvedLeave !== null && d.expectedMinutes === 0;
          const full = d.expectedMinutes > 0 && d.recordedMinutes >= d.expectedMinutes;
          const label = `${formatWeekday(d.date)}: ${formatHoursNumber(d.recordedMinutes)} hours of ${formatHoursNumber(d.expectedMinutes)} expected`;
          return (
            <div key={d.date} className="flex h-full flex-1 flex-col items-center gap-1.5">
              <div role="img" aria-label={label} className="relative flex w-full flex-1 items-end justify-center">
                {d.expectedMinutes > 0 && (
                  <span
                    className="absolute inset-x-0 border-t-2 border-dashed border-chart-ink"
                    style={{ bottom: `${(d.expectedMinutes / scale) * 100}%` }}
                    aria-hidden
                  />
                )}
                {d.recordedMinutes > 0 ? (
                  <span
                    className={`flex w-full max-w-10 items-start justify-center rounded-t-[6px] pt-1 text-[11px] font-semibold motion-safe:animate-fade-up ${
                      full ? "bg-chart-accent text-white" : "bg-chart-accent-soft text-heading"
                    }`}
                    style={{ height: `${(d.recordedMinutes / scale) * 100}%`, animationDelay: `${index * 90}ms` }}
                  >
                    {formatHoursNumber(d.recordedMinutes)}h
                  </span>
                ) : (
                  <span className="pb-1 text-xs text-muted-foreground">{onLeave ? "Leave" : "—"}</span>
                )}
              </div>
              <span className={`text-xs ${d.date === today ? "font-semibold text-heading" : "text-muted-foreground"}`}>
                {formatWeekday(d.date)}
              </span>
            </div>
          );
        })}
      </div>
      <p className="px-5 pt-3 pb-4 text-xs text-muted-foreground">
        {missing > 0 ? <span className="font-semibold text-link">{pluralise(missing, "day")} not logged yet</span> : "Every day so far is logged"}
      </p>
    </Card>
  );
}