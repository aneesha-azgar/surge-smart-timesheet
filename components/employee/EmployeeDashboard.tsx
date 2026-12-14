"use client";

import Link from "next/link";
import { ArrowRight, CircleCheckBig, Clock, ListChecks, Plus, Send, TreePalm } from "lucide-react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { formatShortDate } from "@/lib/domain/dates";
import { formatHours, formatHoursNumber, percent, pluralise } from "@/lib/domain/format";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActivityReviewCenter } from "./ActivityReviewCenter";
import { EmployeeActionsProvider, useEmployeeActions } from "./EmployeeActions";
import { LeaveOverview } from "./LeaveOverview";
import { ProjectSplitCard } from "./ProjectSplitCard";
import { WeekByDayCard } from "./WeekByDayCard";
import { HoursTrendChart } from "@/components/department/HoursTrendChart";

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
        title={`Welcome ${data.viewer.firstName}!`}
        description={`Week ${data.weekNumber} · due ${deadlineText(data)}`}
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
              <Link href="/timesheets" className="inline-flex items-center gap-1 text-sm font-medium text-heading underline-offset-2 hover:underline">
                View review status <ArrowRight className="size-4" aria-hidden />
              </Link>
            )
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <WeekByDayCard summary={summary} today={data.today} />
        <ProjectSplitCard rows={data.rows} projects={data.projects} />
        <LeaveOverview />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <ActivityReviewCenter limit={3} />
        <HoursTrendChart trend={data.trend} description="Last 5 weeks · my timesheets" />
      </div>
    </div>
  );
}