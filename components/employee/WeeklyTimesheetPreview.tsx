"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, Clock, MessageSquare, Plus, Send, TreePalm } from "lucide-react";
import type { DaySummary } from "@/lib/domain/timesheet";
import { formatDayMonth, formatShortDate, formatTimestamp, formatWeekRange, formatWeekday } from "@/lib/domain/dates";
import { formatHours, formatHoursNumber, percent } from "@/lib/domain/format";
import { LEAVE_PORTION_LABEL, LEAVE_TYPE_LABEL } from "@/lib/domain/leave";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Feedback";
import { ProjectLabel, SourceBadge } from "@/components/ui/Identity";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/components/ui/cn";
import { useEmployeeActions } from "./EmployeeActions";

const CHART_HEIGHT = 72;

function leaveLabel(day: DaySummary): string | null {
  const leave = day.approvedLeave ?? day.pendingLeave;
  if (!leave) return null;
  const portion = leave.portion === "full" ? "" : ` (${LEAVE_PORTION_LABEL[leave.portion].toLowerCase()})`;
  return `${LEAVE_TYPE_LABEL[leave.type].replace(" leave", "")}${portion}`;
}

export function WeeklyTimesheetPreview({ showFullLink = true }: { showFullLink?: boolean }) {
  const { data, openEntry, openDay, openSubmit } = useEmployeeActions();
  const { summary, timesheet } = data;
  const editable = timesheet.editable;
  const maxMinutes = Math.max(9 * 60, ...summary.days.map((d) => Math.max(d.recordedMinutes, d.expectedMinutes)));
  const hasLeave = summary.days.some((d) => d.approvedLeave || d.pendingLeave);
  const changes = timesheet.reviews.filter((r) => r.status === "changes_requested");

  return (
    <Card id="weekly-timesheet" aria-labelledby="weekly-timesheet-title" className="scroll-mt-24">
      <CardHeader
        id="weekly-timesheet-title"
        icon={<CalendarClock className="size-4" />}
        title="This week's timesheet"
        description={`Week ${data.weekNumber} · ${formatWeekRange(data.weekStart)}`}
        action={
          <>
            <StatusBadge tone={timesheet.presentation.tone} label={timesheet.presentation.label} />
            {editable && (
              <Button variant="outline" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={() => openEntry({ mode: "add" })}>
                Add time
              </Button>
            )}
          </>
        }
      />

      <div className="px-5 pt-4">
        {changes.length > 0 && (
          <Callout tone="warning" icon={<MessageSquare className="size-4" />} title="Changes requested" className="mb-4">
            <ul className="space-y-1">
              {changes.map((r) => (
                <li key={r.projectId}>
                  <span className="font-medium">{r.projectName}</span>
                  {r.reviewerName && ` · ${r.reviewerName}`}: &ldquo;{r.note}&rdquo;
                </li>
              ))}
            </ul>
          </Callout>
        )}
        {!editable && (
          <Callout tone="info" icon={<Send className="size-4" />} className="mb-4" title={timesheet.presentation.detail}>
            {timesheet.submittedAt && `Submitted ${formatTimestamp(timesheet.submittedAt)}. `}
            Entries are locked while your reviewers look at them.
            {timesheet.reviews.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {timesheet.reviews.map((r) => (
                  <li key={r.projectId}>
                    <StatusBadge
                      size="sm"
                      tone={r.status === "approved" ? "success" : r.status === "changes_requested" ? "warning" : "neutral"}
                      label={`${r.projectName}: ${r.status === "approved" ? "approved" : r.status === "changes_requested" ? "changes requested" : "awaiting review"}`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Callout>
        )}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm text-foreground">
            <span className="font-display text-2xl font-semibold text-heading">{formatHours(summary.recordedMinutes)}</span>
            <span className="ml-1.5">recorded of {formatHours(summary.expectedMinutes)} expected</span>
          </p>
          <p className="text-sm text-foreground">{percent(summary.recordedMinutes, summary.expectedMinutes)}% complete</p>
        </div>
        <ProgressBar className="mt-2" value={summary.recordedMinutes} max={summary.expectedMinutes} label="Hours recorded against expected hours" />
      </div>

      {/* Desktop / tablet: grid with aligned daily chart */}
      <div className="hidden px-5 pt-5 md:block">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="sr-only">
            Hours by project and day for {formatWeekRange(data.weekStart)}. Select a cell to view, edit or add entries.
          </caption>
          <colgroup>
            <col className="w-[30%] lg:w-[32%]" />
            {summary.days.map((d) => (
              <col key={d.date} className={d.isWeekend ? "w-[7%]" : undefined} />
            ))}
            <col className="w-[9%]" />
          </colgroup>
          <thead>
            <tr className="text-xs text-foreground">
              <th scope="col" className="pb-2 text-left font-medium">
                Project
              </th>
              {summary.days.map((d) => (
                <th key={d.date} scope="col" className="pb-2 text-center font-medium">
                  <span
                    className={cn(
                      "inline-flex flex-col items-center rounded-control px-2 py-1 leading-tight",
                      d.date === data.today && "bg-panel text-panel-foreground",
                    )}
                  >
                    <span>{formatWeekday(d.date)}</span>
                    <span className={cn("text-[13px]", d.date === data.today ? "text-panel-foreground" : "text-heading")}>{formatDayMonth(d.date).split(" ")[0]}</span>
                  </span>
                  {d.date === data.today && <span className="sr-only"> (today)</span>}
                </th>
              ))}
              <th scope="col" className="pb-2 text-right font-medium">
                Total
              </th>
            </tr>
            <tr>
              <td className="border-b border-border pb-2 align-bottom">
                <div className="flex flex-col gap-1 text-xs text-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[2px] bg-chart-ink" aria-hidden />
                    Recorded
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-2.5 bg-chart-plan" aria-hidden />
                    Expected
                  </span>
                </div>
              </td>
              {summary.days.map((d) => (
                <td key={d.date} className="border-b border-border pb-2">
                  <DayBar day={d} max={maxMinutes} />
                </td>
              ))}
              <td className="border-b border-border" />
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-foreground">
                  No time recorded yet this week. Accept a suggestion or add time manually.
                </td>
              </tr>
            )}
            {data.rows.map((row) => {
              const project = data.projects.find((p) => p.id === row.projectId);
              return (
                <tr key={row.projectId} className="border-b border-border">
                  <th scope="row" className="py-1.5 pr-2 text-left font-normal text-heading">
                    {project ? <ProjectLabel project={project} /> : row.projectId}
                  </th>
                  {row.perDay.map((minutes, i) => {
                    const day = summary.days[i]!;
                    const label = `${project?.name ?? "Project"}, ${formatShortDate(day.date)}`;
                    const canAdd = editable && minutes === 0;
                    return (
                      <td key={day.date} className={cn("p-0.5 text-center", day.date === data.today && "bg-muted")}>
                        {minutes > 0 ? (
                          <button
                            type="button"
                            onClick={() => openDay({ date: day.date, projectId: row.projectId })}
                            className="h-9 w-full rounded-control font-medium text-heading tabular-nums transition-colors hover:bg-accent"
                            aria-label={`${label}: ${formatHours(minutes)}. View or edit entries`}
                          >
                            {formatHoursNumber(minutes)}
                          </button>
                        ) : canAdd ? (
                          <button
                            type="button"
                            onClick={() => openEntry({ mode: "add", date: day.date, projectId: row.projectId })}
                            className="group/add flex h-9 w-full items-center justify-center rounded-control text-foreground transition-colors hover:bg-accent hover:text-heading"
                            aria-label={`Add time: ${label}`}
                          >
                            <span className="group-hover/add:hidden group-focus-visible/add:hidden" aria-hidden>
                              –
                            </span>
                            <Plus className="hidden size-4 group-hover/add:block group-focus-visible/add:block" aria-hidden />
                          </button>
                        ) : (
                          <span className="text-foreground" aria-label="No time">
                            –
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-1.5 text-right font-medium text-heading tabular-nums">{formatHoursNumber(row.total)}</td>
                </tr>
              );
            })}
            {hasLeave && (
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-2 text-left font-normal text-heading">
                  <span className="inline-flex items-center gap-2">
                    <TreePalm className="size-4 text-foreground" aria-hidden />
                    Leave
                  </span>
                </th>
                {summary.days.map((d) => {
                  const label = leaveLabel(d);
                  return (
                    <td key={d.date} className={cn("px-0.5 py-1.5 text-center", d.date === data.today && "bg-muted")}>
                      {label ? (
                        <span
                          className={cn(
                            "inline-block max-w-full truncate rounded-pill px-1.5 py-0.5 text-[11px] font-medium",
                            d.approvedLeave ? "bg-info-tint text-info" : "border border-dashed border-warning/50 text-warning",
                          )}
                          title={`${label}${d.approvedLeave ? " · approved" : " · pending"}`}
                        >
                          {label}
                          <span className="sr-only">{d.approvedLeave ? ", approved" : ", pending approval"}</span>
                        </span>
                      ) : (
                        <span className="sr-only">None</span>
                      )}
                    </td>
                  );
                })}
                <td />
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="pt-2.5 text-left text-sm font-medium text-heading">
                Recorded
              </th>
              {summary.days.map((d) => (
                <td key={d.date} className={cn("pt-2.5 text-center font-medium text-heading tabular-nums", d.date === data.today && "bg-muted")}>
                  {d.recordedMinutes > 0 ? formatHoursNumber(d.recordedMinutes) : "–"}
                </td>
              ))}
              <td className="pt-2.5 text-right font-display text-base font-semibold text-heading tabular-nums">
                {formatHoursNumber(summary.recordedMinutes)}
              </td>
            </tr>
            <tr className="text-foreground">
              <th scope="row" className="pt-1 pb-1 text-left text-sm font-normal">
                Expected
              </th>
              {summary.days.map((d) => (
                <td key={d.date} className={cn("pt-1 pb-1 text-center tabular-nums", d.date === data.today && "bg-muted")}>
                  {d.expectedMinutes > 0 ? formatHoursNumber(d.expectedMinutes) : "–"}
                </td>
              ))}
              <td className="pt-1 pb-1 text-right tabular-nums">{formatHoursNumber(summary.expectedMinutes)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Mobile: one row per day, no horizontal scrolling */}
      <ul className="flex flex-col px-5 pt-4 md:hidden">
        {summary.days.map((d) => {
          const entries = data.entries.filter((e) => e.date === d.date);
          const label = leaveLabel(d);
          return (
            <li key={d.date} className="border-b border-border py-2 last:border-0">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-1.5 [&::-webkit-details-marker]:hidden">
                  <span className={cn("w-16 shrink-0 text-sm", d.date === data.today ? "font-semibold text-heading" : "text-foreground")}>
                    {formatWeekday(d.date)} {formatDayMonth(d.date).split(" ")[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    {label && (
                      <span className={cn("rounded-pill px-2 py-0.5 text-xs font-medium", d.approvedLeave ? "bg-info-tint text-info" : "bg-warning-tint text-warning")}>
                        {label}
                        {d.pendingLeave && !d.approvedLeave ? " · pending" : ""}
                      </span>
                    )}
                  </span>
                  <span className="text-sm font-medium text-heading tabular-nums">
                    {formatHours(d.recordedMinutes)}
                    <span className="font-normal text-foreground"> / {formatHours(d.expectedMinutes)}</span>
                  </span>
                </summary>
                <div className="pb-2 pl-[76px]">
                  {entries.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No entries.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {entries.map((e) => {
                        const project = data.projects.find((p) => p.id === e.projectId);
                        return (
                          <li key={e.id}>
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() => openEntry({ mode: "edit", entry: e })}
                              className="flex w-full items-start justify-between gap-2 rounded-control text-left text-sm disabled:cursor-default"
                            >
                              <span className="min-w-0">
                                <span className="block text-heading">{e.taskLabel}</span>
                                <span className="mt-0.5 flex items-center gap-2 text-xs text-foreground">
                                  {project && <ProjectLabel project={project} />}
                                  {e.source && <SourceBadge source={e.source} />}
                                </span>
                              </span>
                              <span className="shrink-0 font-medium text-heading tabular-nums">{formatHours(e.minutes)}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {editable && (
                    <Button variant="ghost" size="sm" className="mt-2 -ml-3" icon={<Plus className="size-4" aria-hidden />} onClick={() => openEntry({ mode: "add", date: d.date })}>
                      Add time
                    </Button>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      {summary.days.some((d) => d.workedOnLeave) && (
        <div className="px-5 pt-3">
          <p className="flex items-start gap-2 text-xs text-foreground">
            <TreePalm className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Work recorded on an approved leave day is kept alongside the leave record - neither replaces the other.
          </p>
        </div>
      )}

      <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border bg-muted px-5 py-4 sm:flex-row sm:items-center sm:justify-between rounded-b-card">
        <p className="flex items-center gap-2 text-sm text-foreground">
          <Clock className="size-4" aria-hidden />
          {editable ? `Due ${data.deadlineLabel}. Nothing is submitted automatically.` : timesheet.presentation.detail}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {showFullLink && (
            <Link href="/timesheets" className={buttonClasses("outline", "md", "", { forLink: true })}>
              Open full timesheet
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
          {editable && (
            <Button size="md" variant="primary" onClick={openSubmit} icon={<Send className="size-4" aria-hidden />}>
              Review &amp; submit
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function DayBar({ day, max }: { day: DaySummary; max: number }) {
  const recorded = (day.recordedMinutes / max) * CHART_HEIGHT;
  const expected = (day.expectedMinutes / max) * CHART_HEIGHT;
  const leave = day.approvedLeave ? `, approved ${LEAVE_TYPE_LABEL[day.approvedLeave.type].toLowerCase()}` : "";
  const label = `${formatShortDate(day.date)}: ${formatHours(day.recordedMinutes)} recorded, ${formatHours(day.expectedMinutes)} expected${leave}`;
  return (
    <div
      role="img"
      tabIndex={0}
      aria-label={label}
      className="group relative mx-auto flex justify-center rounded-control outline-offset-2"
      style={{ height: CHART_HEIGHT }}
    >
      {day.expectedMinutes > 0 && (
        <span className="absolute inset-x-1 z-10 h-0.5 rounded-pill bg-chart-plan" style={{ bottom: expected }} aria-hidden />
      )}
      <span
        className={cn("surge-bar absolute bottom-0 w-5 max-w-[60%] rounded-t-[4px] transition-[height] duration-700 ease-[var(--ease-out-soft)]", day.recordedMinutes > 0 ? "bg-chart-ink" : "bg-transparent")}
        style={{ height: Math.max(day.recordedMinutes > 0 ? 3 : 0, recorded) }}
        aria-hidden
      />
      <span
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-48 -translate-x-1/2 rounded-control bg-panel px-2.5 py-1.5 text-left text-xs text-panel-foreground opacity-0 shadow-pop transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
        aria-hidden
      >
        <span className="block font-medium">{formatShortDate(day.date)}</span>
        <span className="block text-panel-muted">
          {formatHours(day.recordedMinutes)} recorded · {formatHours(day.expectedMinutes)} expected
        </span>
        {day.approvedLeave && <span className="block text-panel-muted">On approved leave</span>}
      </span>
    </div>
  );
}
