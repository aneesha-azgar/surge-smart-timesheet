"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  CalendarPlus,
  CircleCheckBig,
  Clock,
  ListChecks,
  Plus,
  Send,
  TreePalm,
  Zap,
} from "lucide-react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { greetingFor } from "@/lib/domain/clock";
import { formatShortDate } from "@/lib/domain/dates";
import { formatHours, formatHoursNumber, percent, pluralise } from "@/lib/domain/format";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/components/ui/cn";
import { ActivityReviewCenter } from "./ActivityReviewCenter";
import { EmployeeActionsProvider, useEmployeeActions } from "./EmployeeActions";
import { LeaveOverview } from "./LeaveOverview";
import { WeeklyTimesheetPreview } from "./WeeklyTimesheetPreview";

export function EmployeeDashboard({ data }: { data: EmployeeWorkspace }) {
  return (
    <EmployeeActionsProvider data={data}>
      <EmployeeDashboardContent />
    </EmployeeActionsProvider>
  );
}

function deadlineText(data: EmployeeWorkspace): string {
  const today = formatShortDate(data.today);
  return data.deadlineLabel.startsWith(today) ? `today, ${data.deadlineLabel.split(", ")[1]}` : data.deadlineLabel;
}

function EmployeeDashboardContent() {
  const { data, openEntry, openSubmit } = useEmployeeActions();
  const { summary, pending, timesheet, leave } = data;
  const annual = leave.balances.find((b) => b.type === "annual")!;
  const others = leave.balances.filter((b) => b.type !== "annual");
  const pendingLeaveDays = leave.balances.reduce((s, b) => s + b.pending, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${greetingFor()}, ${data.viewer.firstName}`}
        description="Here's your work summary for this week."
        actions={
          timesheet.editable ? (
            <>
              <Button size="md" variant="outline" icon={<Plus className="size-4" aria-hidden />} onClick={() => openEntry({ mode: "add" })}>
                Add time
              </Button>
              <Button size="md" variant="primary" icon={<Send className="size-4" aria-hidden />} onClick={openSubmit}>
                Review &amp; submit
              </Button>
            </>
          ) : (
            <StatusBadge tone={timesheet.presentation.tone} label={`${timesheet.presentation.label} · ${timesheet.presentation.detail}`} />
          )
        }
      />

      <NextStep />

      <section aria-label="Weekly summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Hours logged"
          value={formatHoursNumber(summary.recordedMinutes)}
          unit={`/ ${formatHours(summary.expectedMinutes)} expected`}
          icon={<Clock className="size-4" />}
          detail={
            <>
              {percent(summary.recordedMinutes, summary.expectedMinutes)}% of this week
              {summary.approvedLeaveMinutes > 0 && ` · ${formatHours(summary.approvedLeaveMinutes)} leave excluded`}
            </>
          }
          footer={<ProgressBar value={summary.recordedMinutes} max={summary.expectedMinutes} label="Hours logged against expected" />}
        />
        <StatCard
          index={1}
          label="Suggestions to review"
          value={pending.count}
          icon={<ListChecks className="size-4" />}
          emphasis={pending.count > 0 && timesheet.editable}
          detail={
            !timesheet.editable
              ? pending.count > 0
                ? "Week submitted - these can no longer be added"
                : "Week submitted"
              : pending.count > 0
                ? `${formatHours(pending.knownMinutes)} of meetings · ${pending.needsDuration} need your time`
                : "Nothing waiting - nice work"
          }
          footer={
            pending.count > 0 && timesheet.editable ? (
              <a href="#activity-review" className="inline-flex items-center gap-1 text-sm font-medium text-heading underline-offset-2 hover:underline">
                Review now <ArrowRight className="size-4" aria-hidden />
              </a>
            ) : undefined
          }
        />
        <StatCard
          index={2}
          label="Annual leave available"
          value={annual.available}
          unit={annual.available === 1 ? "day" : "days"}
          icon={<TreePalm className="size-4" />}
          detail={others.map((b) => `${b.type === "casual" ? "Casual" : "Sick"} ${b.available}`).join(" · ")}
          footer={
            pendingLeaveDays > 0 ? (
              <p className="text-sm text-foreground">{pluralise(pendingLeaveDays, "day")} awaiting approval</p>
            ) : undefined
          }
        />
        <StatCard
          index={3}
          label="Timesheet status"
          value={<span className="text-[1.625rem]">{timesheet.presentation.label}</span>}
          icon={timesheet.editable ? <Send className="size-4" /> : <CircleCheckBig className="size-4" />}
          detail={timesheet.editable ? `Due ${deadlineText(data)}` : timesheet.presentation.detail}
          footer={
            timesheet.editable ? (
              <button type="button" onClick={openSubmit} className="inline-flex items-center gap-1 text-sm font-medium text-heading underline-offset-2 hover:underline">
                Review &amp; submit <ArrowRight className="size-4" aria-hidden />
              </button>
            ) : (
              <Link href="#weekly-timesheet" className="inline-flex items-center gap-1 text-sm font-medium text-heading underline-offset-2 hover:underline">
                View review status <ArrowRight className="size-4" aria-hidden />
              </Link>
            )
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <ActivityReviewCenter limit={4} />
        <div className="flex flex-col gap-6">
          <QuickActions />
          <LeaveOverview />
        </div>
      </div>

      <WeeklyTimesheetPreview />
    </div>
  );
}

/** One clear recommendation for what to do next, derived from the data. */
function NextStep() {
  const { data, openSubmit, openEntry } = useEmployeeActions();
  const { pending, summary, timesheet } = data;
  const shortfall = summary.expectedMinutes - summary.recordedMinutes;

  let icon: ReactNode = <Zap className="size-4" />;
  let message: ReactNode;
  let action: ReactNode = null;
  if (!timesheet.editable) {
    icon = <CircleCheckBig className="size-4" />;
    message = <>Your week is submitted. We&apos;ll notify you when reviewers respond.</>;
  } else if (pending.count > 0) {
    icon = <ListChecks className="size-4" />;
    message = (
      <>
        <span className="font-medium text-heading">Next: review {pluralise(pending.count, "suggestion")}</span> from Outlook, Jira and GitHub,
        then submit by {deadlineText(data)}.
      </>
    );
    action = (
      <a href="#activity-review" className="inline-flex h-8 items-center gap-1 rounded-control px-3 text-sm font-medium text-heading hover:bg-accent">
        Start review <ArrowRight className="size-4" aria-hidden />
      </a>
    );
  } else if (shortfall > 0) {
    message = (
      <>
        <span className="font-medium text-heading">Next: add the remaining {formatHours(shortfall)}</span> or explain the difference when you
        submit.
      </>
    );
    action = (
      <Button variant="ghost" size="sm" onClick={() => openEntry({ mode: "add" })}>
        Add time
      </Button>
    );
  } else {
    message = (
      <>
        <span className="font-medium text-heading">Your week looks complete.</span> Review and submit when you&apos;re ready.
      </>
    );
    action = (
      <Button variant="ghost" size="sm" onClick={openSubmit}>
        Review &amp; submit
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-card border border-border bg-muted px-4 py-3 animate-enter sm:flex-row sm:items-center">
      <span className="flex items-start gap-3 text-sm text-foreground sm:flex-1 sm:items-center">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-panel text-panel-foreground" aria-hidden>
          {icon}
        </span>
        <span>{message}</span>
      </span>
      {action}
    </div>
  );
}

function QuickActions() {
  const { data, openEntry, openLeave } = useEmployeeActions();
  const tile =
    "group flex w-full items-start gap-3 rounded-control border border-border bg-card p-3 text-left transition-[border-color,box-shadow,transform] duration-150 hover:border-foreground/30 hover:shadow-card active:translate-y-px";
  const iconWrap =
    "flex size-8 shrink-0 items-center justify-center rounded-control bg-accent text-heading transition-colors duration-150 group-hover:bg-panel group-hover:text-panel-foreground";
  return (
    <Card aria-labelledby="quick-actions-title">
      <CardHeader id="quick-actions-title" title="Quick actions" />
      <div className="grid grid-cols-1 gap-2 p-5 pt-4 sm:grid-cols-2 xl:grid-cols-1">
        <a href="#activity-review" className={tile}>
          <span className={iconWrap} aria-hidden>
            <ListChecks className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2 text-sm font-medium text-heading">
              Review suggestions
              {data.pending.count > 0 && (
                <span className="rounded-pill bg-panel px-1.5 text-xs leading-5 text-panel-foreground">{data.pending.count}</span>
              )}
            </span>
            <span className="block text-sm text-muted-foreground">Confirm, edit or dismiss</span>
          </span>
        </a>
        <button type="button" className={cn(tile, !data.timesheet.editable && "pointer-events-none opacity-50")} disabled={!data.timesheet.editable} onClick={() => openEntry({ mode: "add" })}>
          <span className={iconWrap} aria-hidden>
            <Plus className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-heading">Add time entry</span>
            <span className="block text-sm text-muted-foreground">Manual entry, any project</span>
          </span>
        </button>
        <Link href="/timesheets" className={tile}>
          <span className={iconWrap} aria-hidden>
            <Clock className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-heading">Open full timesheet</span>
            <span className="block text-sm text-muted-foreground">All entries by day</span>
          </span>
        </Link>
        <button type="button" className={tile} onClick={openLeave}>
          <span className={iconWrap} aria-hidden>
            <CalendarPlus className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-heading">Request leave</span>
            <span className="block text-sm text-muted-foreground">Checked against your balance</span>
          </span>
        </button>
      </div>
    </Card>
  );
}
