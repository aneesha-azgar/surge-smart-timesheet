"use client";

import { Check, Hourglass, Minus, TreePalm, TriangleExclamationPoint, UsersRound, type LucideIcon } from "lucide-react";
import type { AvailabilityMemberView } from "@/lib/queries/views";
import type { DayAvailability, DayAvailabilityState } from "@/lib/domain/team";
import { formatDayMonth, formatShortDate, formatWeekRange, formatWeekday } from "@/lib/domain/dates";
import { formatHours } from "@/lib/domain/format";
import { LEAVE_TYPE_LABEL } from "@/lib/domain/leave";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Identity";
import { Segmented } from "@/components/ui/Segmented";
import { cn } from "@/components/ui/cn";
import { useManagerActions } from "./ManagerActions";

/**
 * Exceptions stand out, routine availability stays quiet. Every state has
 * an icon and a text label, so colour is never the only signal.
 */
const STATE: Record<DayAvailabilityState, { label: string; icon: LucideIcon; className: string }> = {
  available: { label: "Available", icon: Check, className: "text-foreground" },
  partial_leave: { label: "Half day", icon: TreePalm, className: "bg-info-tint text-info" },
  leave: { label: "On leave", icon: TreePalm, className: "bg-panel text-panel-foreground" },
  pending_leave: { label: "Leave requested", icon: Hourglass, className: "bg-warning-tint text-warning" },
  not_scheduled: { label: "Not scheduled", icon: Minus, className: "border border-dashed border-border text-foreground" },
  weekend: { label: "Weekend", icon: Minus, className: "text-foreground" },
};

function dayLabel(day: DayAvailability): string {
  const base = STATE[day.state].label;
  const portion = day.portion === "am" ? "AM" : day.portion === "pm" ? "PM" : null;
  if (day.state === "leave" && day.leaveType) return LEAVE_TYPE_LABEL[day.leaveType].replace(" leave", "");
  if (day.state === "partial_leave") return `${portion ?? "Half"} leave`;
  if (day.state === "pending_leave" && portion) return `${portion} requested`;
  return base;
}

function DayCell({ day, compact = false, isToday }: { day: DayAvailability; compact?: boolean; isToday: boolean }) {
  const meta = STATE[day.state];
  const Icon = meta.icon;
  const label = dayLabel(day);
  const detail =
    day.state === "available" || day.state === "pending_leave" || day.state === "partial_leave"
      ? `${formatHours(day.availableMinutes)} available`
      : "";
  return (
    <span
      title={`${formatShortDate(day.date)}: ${label}${detail ? ` · ${detail}` : ""}`}
      className={cn(
        "inline-flex w-full items-center justify-center gap-1 rounded-control font-medium whitespace-nowrap",
        compact ? "h-8 text-[11px]" : "h-8 px-1.5 text-xs",
        meta.className,
        isToday && day.state === "available" && "bg-muted",
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {/* Icon-only below 1280px; the label remains available to screen readers. */}
      <span className={cn("truncate", compact ? "sr-only" : "max-xl:sr-only")}>{label}</span>
      {compact && <span className="sr-only">{formatShortDate(day.date)}</span>}
    </span>
  );
}

function Legend() {
  const items: DayAvailabilityState[] = ["available", "leave", "partial_leave", "pending_leave", "not_scheduled"];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-foreground" aria-label="Legend">
      {items.map((state) => {
        const meta = STATE[state];
        const Icon = meta.icon;
        return (
          <li key={state} className="flex items-center gap-1.5">
            <span className={cn("inline-flex size-5 items-center justify-center rounded-[5px]", meta.className)} aria-hidden>
              <Icon className="size-3" />
            </span>
            {meta.label}
          </li>
        );
      })}
      <li className="flex items-center gap-1.5">
        <TriangleExclamationPoint className="size-4 text-warning" aria-hidden />
        Capacity conflict
      </li>
    </ul>
  );
}

function CapacityText({ member }: { member: AvailabilityMemberView }) {
  return (
    <div className="text-right text-xs leading-snug">
      <p className="text-heading">
        <span className="font-medium tabular-nums">{formatHours(member.availableMinutes)}</span>
        <span className="text-foreground"> available</span>
      </p>
      <p className="text-foreground tabular-nums">{formatHours(member.inScopeAllocatedMinutes)} your projects</p>
      {member.conflict?.kind === "over_allocated" && (
        <p className="mt-0.5 inline-flex items-center gap-1 font-medium text-warning">
          <TriangleExclamationPoint className="size-3.5" aria-hidden />
          Over-allocated
        </p>
      )}
      {member.conflict?.kind === "leave_reduces_capacity" && <p className="mt-0.5 text-foreground">Reduced by leave</p>}
    </div>
  );
}

export function TeamAvailabilityGrid() {
  const { data, availabilityWeek, setAvailabilityWeek } = useManagerActions();
  const week = data.availability[availabilityWeek] ?? data.availability[0]!;
  const showWeekend = week.members.some((m) => m.days.slice(5).some((d) => d.scheduledMinutes > 0));
  const dayCount = showWeekend ? 7 : 5;
  const dates = week.members[0]?.days.slice(0, dayCount).map((d) => d.date) ?? [];
  const { summary } = week;
  const overAllocated = week.members.filter((m) => m.conflict?.kind === "over_allocated").length;
  const reduced = week.members.filter((m) => m.conflict?.kind === "leave_reduces_capacity").length;

  return (
    <Card id="team-availability" tabIndex={-1} aria-labelledby="team-availability-title" className="scroll-mt-24 focus:outline-none">
      <CardHeader
        id="team-availability-title"
        icon={<UsersRound className="size-4" />}
        title="Team availability"
        description={`${week.label} · ${formatWeekRange(week.weekStart)}. Check who is away before assigning new work.`}
        action={
          <Segmented
            label="Week"
            value={String(availabilityWeek)}
            onChange={(v) => setAvailabilityWeek(Number(v))}
            options={data.availability.map((w, i) => ({ value: String(i), label: w.label }))}
          />
        }
      />

      <div className="flex flex-wrap gap-x-8 gap-y-3 px-5 pt-4 text-sm">
        <p>
          <span className="font-display text-xl font-semibold text-heading">{formatHours(summary.availableMinutes)}</span>
          <span className="ml-1.5 text-foreground">available of {formatHours(summary.scheduledMinutes)} scheduled</span>
        </p>
        <p>
          <span className="font-display text-xl font-semibold text-heading">{formatHours(summary.inScopeAllocatedMinutes)}</span>
          <span className="ml-1.5 text-foreground">allocated to your projects</span>
        </p>
        <p>
          <span className="font-display text-xl font-semibold text-heading">{overAllocated}</span>
          <span className="ml-1.5 text-foreground">
            over-allocated{reduced > 0 && ` · ${reduced} with capacity reduced by leave`}
          </span>
        </p>
      </div>

      <div className="px-5 pt-4">
        <Legend />
      </div>

      {/* Tablet & desktop */}
      <div className="hidden px-5 pt-3 pb-5 md:block">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="sr-only">Availability per team member and day, {formatWeekRange(week.weekStart)}</caption>
          <colgroup>
            <col className="w-[30%] xl:w-[26%]" />
            {dates.map((d) => (
              <col key={d} />
            ))}
            <col className="w-[22%] xl:w-[17%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-border text-xs text-foreground">
              <th scope="col" className="py-2 text-left font-medium">
                Team member
              </th>
              {dates.map((d) => (
                <th key={d} scope="col" className="py-2 text-center font-medium">
                  <span className={cn("rounded-control px-2 py-0.5", d === data.today && "bg-panel text-panel-foreground")}>
                    {formatWeekday(d)} {formatDayMonth(d).split(" ")[0]}
                  </span>
                  {d === data.today && <span className="sr-only"> (today)</span>}
                </th>
              ))}
              <th scope="col" className="py-2 text-right font-medium">
                Capacity
              </th>
            </tr>
          </thead>
          <tbody>
            {week.members.map((m) => (
              <tr
                key={m.employeeId}
                className={cn("border-b border-border last:border-0", m.conflict?.kind === "over_allocated" && "bg-warning-tint/50")}
              >
                <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={m.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-heading">{m.name}</span>
                      <span className="block truncate text-xs text-foreground">
                        {m.title}
                      </span>
                    </span>
                  </span>
                </th>
                {m.days.slice(0, dayCount).map((d) => (
                  <td key={d.date} className="px-0.5 py-2.5">
                    <DayCell day={d} isToday={d.date === data.today} />
                  </td>
                ))}
                <td className="py-2.5 pl-2">
                  <CapacityText member={m} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phone */}
      <ul className="flex flex-col gap-3 px-5 pt-3 pb-5 md:hidden">
        {week.members.map((m) => (
          <li
            key={m.employeeId}
            className={cn("rounded-control border p-3", m.conflict?.kind === "over_allocated" ? "border-warning/40" : "border-border")}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar name={m.name} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-heading">{m.name}</span>
                  <span className="block truncate text-xs text-foreground">{m.title}</span>
                </span>
              </span>
              <CapacityText member={m} />
            </div>
            <ol className="mt-3 grid grid-cols-5 gap-1.5">
              {m.days.slice(0, 5).map((d) => (
                <li key={d.date} className="text-center">
                  <span className="mb-1 block text-[11px] text-foreground">{formatWeekday(d.date)}</span>
                  <DayCell day={d} compact isToday={d.date === data.today} />
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </Card>
  );
}
