"use client";

import { useTransition } from "react";
import { FolderKanban, Pencil, Plus, Send, ShieldCheck } from "lucide-react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import type { ActivitySource } from "@/lib/domain/types";
import { formatLongDate } from "@/lib/domain/dates";
import { formatHours, percent } from "@/lib/domain/format";
import { setSourcePreferenceAction } from "@/lib/server/actions/timesheet";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { ProjectLabel, SOURCE_META, SourceBadge } from "@/components/ui/Identity";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/components/ui/cn";
import { ActivityReviewCenter } from "./ActivityReviewCenter";
import { EmployeeActionsProvider, useEmployeeActions } from "./EmployeeActions";
import { LeaveOverview } from "./LeaveOverview";
import { WeeklyTimesheetPreview } from "./WeeklyTimesheetPreview";

/* ---------------- /timesheets ---------------- */

export function TimesheetPage({ data }: { data: EmployeeWorkspace }) {
  return (
    <EmployeeActionsProvider data={data}>
      <div className="flex flex-col gap-6">
        <TimesheetHeader />
        <WeeklyTimesheetPreview showFullLink={false} />
        <EntriesByDay />
      </div>
    </EmployeeActionsProvider>
  );
}

function TimesheetHeader() {
  const { data, openEntry, openSubmit } = useEmployeeActions();
  return (
    <PageHeader
      title="Timesheet"
      description="Every entry for the week, grouped by day. Manual entries and accepted suggestions appear together."
      actions={
        data.timesheet.editable && (
          <>
            <Button size="md" variant="outline" icon={<Plus className="size-4" aria-hidden />} onClick={() => openEntry({ mode: "add" })}>
              Add time
            </Button>
            <Button size="md" variant="primary" icon={<Send className="size-4" aria-hidden />} onClick={openSubmit}>
              Review &amp; submit
            </Button>
          </>
        )
      }
    />
  );
}

function EntriesByDay() {
  const { data, openEntry } = useEmployeeActions();
  const days = data.summary.days.filter((d) => !d.isWeekend || d.recordedMinutes > 0);
  return (
    <Card aria-labelledby="entries-title">
      <CardHeader id="entries-title" title="Entries by day" description="Select an entry to edit it while the week is open." />
      <div className="flex flex-col divide-y divide-border px-5 pb-2">
        {days.map((day) => {
          const entries = data.entries.filter((e) => e.date === day.date);
          return (
            <section key={day.date} aria-label={formatLongDate(day.date)} className="py-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-sans text-sm font-medium text-heading">
                  {formatLongDate(day.date)}
                  {day.date === data.today && <span className="ml-2 rounded-pill bg-panel px-2 py-0.5 text-xs text-panel-foreground">Today</span>}
                </h3>
                <span className="text-sm text-foreground tabular-nums">
                  {formatHours(day.recordedMinutes)} / {formatHours(day.expectedMinutes)}
                </span>
              </div>
              {entries.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">{day.approvedLeave ? "On approved leave." : "No time recorded."}</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {entries.map((e) => {
                    const project = data.projects.find((p) => p.id === e.projectId);
                    return (
                      <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-border px-3 py-2">
                        <span className="min-w-0 flex-1 text-sm text-heading">{e.taskLabel}</span>
                        {project && <ProjectLabel project={project} className="text-xs text-foreground" />}
                        {e.source ? <SourceBadge source={e.source} /> : <span className="text-xs text-foreground">Manual</span>}
                        <span className="w-14 text-right text-sm font-medium text-heading tabular-nums">{formatHours(e.minutes)}</span>
                        {data.timesheet.editable && (
                          <Button variant="ghost" size="sm" icon={<Pencil className="size-3.5" aria-hidden />} onClick={() => openEntry({ mode: "edit", entry: e })} aria-label={`Edit ${e.taskLabel}`}>
                            Edit
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </Card>
  );
}

/* ---------------- /suggestions ---------------- */

export function SuggestionsPage({ data }: { data: EmployeeWorkspace }) {
  return (
    <EmployeeActionsProvider data={data}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Suggested activities"
          description="Activity metadata from your connected tools, turned into suggestions. Nothing reaches your timesheet until you accept it."
        />
        <ActivityReviewCenter standalone />
      </div>
    </EmployeeActionsProvider>
  );
}

/* ---------------- /leave ---------------- */

export function LeavePage({ data }: { data: EmployeeWorkspace }) {
  return (
    <EmployeeActionsProvider data={data}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Leave"
          description={`Balances, requests and history. Requests go to ${data.leave.approverName ?? "your manager"} and approved leave appears on your timesheet.`}
        />
        <div className="max-w-3xl">
          <LeaveOverview standalone />
        </div>
      </div>
    </EmployeeActionsProvider>
  );
}

/* ---------------- /projects ---------------- */

export function ProjectsPage({ data }: { data: EmployeeWorkspace }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My projects" description="Your planned allocation against the time recorded this week." />
      {data.allocations.length === 0 ? (
        <Card>
          <EmptyState icon={<FolderKanban className="size-5" />} title="No project assignments" description="Your manager assigns projects. Ask them if something is missing." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.allocations.map((a, i) => {
            const project = data.projects.find((p) => p.id === a.projectId)!;
            const recorded = data.rows.find((r) => r.projectId === a.projectId)?.total ?? 0;
            const reviewer = data.reviewers.find((r) => r.projectId === a.projectId)?.reviewerName;
            return (
              <Card key={a.projectId} className="p-5 animate-enter" style={{ animationDelay: `${i * 60}ms` }}>
                <ProjectLabel project={project} showCode className="text-base font-medium text-heading" />
                <p className="mt-1 text-sm text-foreground">Hours reviewed by {reviewer ?? "your manager"}</p>
                <p className="mt-4 text-sm text-foreground">
                  <span className="font-display text-2xl font-semibold text-heading">{formatHours(recorded)}</span> of {a.hoursPerWeek}h planned this
                  week
                </p>
                <ProgressBar className="mt-2" value={recorded} max={a.hoursPerWeek * 60} label={`${project.name}: recorded against planned hours`} />
                <p className="mt-2 text-xs text-muted-foreground">{percent(recorded, a.hoursPerWeek * 60)}% of this week&apos;s allocation</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- /settings ---------------- */

export function SettingsPanel({ data }: { data: EmployeeWorkspace }) {
  const sources: ActivitySource[] = ["outlook", "jira", "github"];
  return (
    <Card aria-labelledby="sources-title">
      <CardHeader
        id="sources-title"
        icon={<ShieldCheck className="size-4" />}
        title="Activity sources"
        description="Choose which connected tools may suggest entries for you. Integrations are read-only and simulated in this demo."
      />
      <ul className="divide-y divide-border px-5 pb-2">
        {sources.map((s) => (
          <SourceToggle key={s} source={s} enabled={data.enabledSources[s]} />
        ))}
      </ul>
    </Card>
  );
}

function SourceToggle({ source, enabled }: { source: ActivitySource; enabled: boolean }) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const meta = SOURCE_META[source];
  const Icon = meta.icon;
  const id = `source-${source}`;
  return (
    <li className="flex items-start gap-4 py-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-muted text-heading" aria-hidden>
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-sm font-medium text-heading">
          {meta.label}
        </label>
        <p className="mt-0.5 text-sm text-muted-foreground">{meta.what}</p>
        <p className="mt-1 text-xs text-foreground">Connection: simulated (demo) · Enabled for Engineering by your administrator</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={enabled}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await setSourcePreferenceAction({ source, enabled: !enabled });
            toast.show(result.ok ? result.message : result.error, { tone: result.ok ? "success" : "error" });
          })
        }
        className={cn(
          "relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-pill transition-colors duration-200 disabled:opacity-60",
          enabled ? "bg-panel" : "bg-chart-plan",
        )}
      >
        <span className="sr-only">{enabled ? "On" : "Off"}</span>
        <span
          className={cn(
            "inline-block size-5 rounded-full bg-white shadow-card transition-transform duration-200 ease-[var(--ease-out-soft)]",
            enabled ? "translate-x-[22px]" : "translate-x-0.5",
          )}
          aria-hidden
        />
      </button>
    </li>
  );
}
