"use client";

import { useState } from "react";
import { CalendarDays, Check, Minus, TreePalm, type LucideIcon } from "lucide-react";
import type { ColleagueCalendar as CalendarData } from "@/lib/queries/employee";
import { formatDayMonth, formatShortDate, formatWeekRange, formatWeekday } from "@/lib/domain/dates";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Identity";
import { Segmented } from "@/components/ui/Segmented";
import { cn } from "@/components/ui/cn";

const STATE: Record<"available" | "partial" | "away" | "off", { label: string; icon: LucideIcon; className: string }> = {
  available: { label: "Available", icon: Check, className: "text-foreground" },
  partial: { label: "Half day", icon: TreePalm, className: "bg-info-tint text-info" },
  away: { label: "Away", icon: TreePalm, className: "bg-panel text-panel-foreground" },
  off: { label: "Not working", icon: Minus, className: "border border-dashed border-border text-foreground" },
};

export function ColleagueCalendar({ data }: { data: CalendarData }) {
  const [index, setIndex] = useState(0);
  const week = data.weeks[index]!;
  const dates = week.people[0]?.days.map((d) => d.date) ?? [];
  return (
    <Card aria-labelledby="calendar-title">
      <CardHeader
        id="calendar-title"
        icon={<CalendarDays className="size-4" />}
        title="Who's around"
        description={`${week.label} · ${formatWeekRange(week.weekStart)}. People you share a project with - leave reasons are never shown.`}
        action={
          <Segmented
            label="Week"
            value={String(index)}
            onChange={(v) => setIndex(Number(v))}
            options={data.weeks.map((w, i) => ({ value: String(i), label: w.label }))}
          />
        }
      />
      <div className="px-5 pt-4 pb-5">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="sr-only">Colleague availability for {formatWeekRange(week.weekStart)}</caption>
          <thead>
            <tr className="border-b border-border text-xs text-foreground">
              <th scope="col" className="w-[40%] py-2 text-left font-medium sm:w-[34%]">
                Colleague
              </th>
              {dates.map((d) => (
                <th key={d} scope="col" className="py-2 text-center font-medium">
                  <span className={cn("inline-flex flex-col rounded-control px-1.5 py-0.5 leading-tight sm:flex-row sm:gap-1", d === data.today && "bg-panel text-panel-foreground")}>
                    <span>{formatWeekday(d)}</span>
                    <span>{formatDayMonth(d).split(" ")[0]}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {week.people.map((p) => (
              <tr key={p.name} className="border-b border-border last:border-0">
                <th scope="row" className="py-2.5 text-left font-normal">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={p.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-heading">{p.name}</span>
                      <span className="block truncate text-xs text-foreground">{p.title}</span>
                    </span>
                  </span>
                </th>
                {p.days.map((d) => {
                  const meta = STATE[d.state];
                  const Icon = meta.icon;
                  return (
                    <td key={d.date} className="px-0.5 py-2.5">
                      <span
                        title={`${formatShortDate(d.date)}: ${meta.label}`}
                        className={cn("inline-flex h-8 w-full items-center justify-center gap-1 rounded-control text-xs font-medium", meta.className)}
                      >
                        <Icon className="size-3.5 shrink-0" aria-hidden />
                        <span className="truncate max-sm:sr-only">{meta.label}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
