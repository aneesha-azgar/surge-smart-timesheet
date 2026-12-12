"use client";

import Link from "next/link";
import { ArrowRight, ClipboardCheck, ScrollText, TreePalm, UserCheck, UsersRound } from "lucide-react";
import type { ManagerWorkspace } from "@/lib/queries/views";
import { formatShortDate, formatTimestamp } from "@/lib/domain/dates";
import { pluralise } from "@/lib/domain/format";
import { LEAVE_TYPE_LABEL } from "@/lib/domain/leave";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { Avatar } from "@/components/ui/Identity";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { HoursTrendChart } from "@/components/department/HoursTrendChart";
import { ProjectHoursCard } from "@/components/department/ProjectHoursCard";
import { StatusDonut } from "@/components/department/StatusDonut";
import { ManagerActionsProvider, useManagerActions } from "./ManagerActions";

export function ManagerDashboard({ data }: { data: ManagerWorkspace }) {
  return (
    <ManagerActionsProvider data={data}>
      <ManagerDashboardContent />
    </ManagerActionsProvider>
  );
}

function projectNames(data: ManagerWorkspace): string {
  const names = data.managedProjects.map((p) => p.name);
  return names.length <= 1 ? (names[0] ?? "your projects") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function ManagerDashboardContent() {
  const { data } = useManagerActions();
  const { kpis } = data;
  const thisWeek = data.availability[0]!;
  // The donut understands the same status codes as the department head's view.
  const statusRows = data.report.rows.map((r) => ({
    name: r.name,
    statusCode: r.status === "not_submitted" ? ("not_started" as const) : r.status,
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome ${data.viewer.firstName}!`}
        description={projectNames(data)}
        actions={
          <Link href="/approvals" className={buttonClasses("primary", "md", "", { forLink: true })}>
            <ClipboardCheck className="size-4" aria-hidden />
            Open approvals
          </Link>
        }
      />

      <section aria-label="Team overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Team members"
          value={kpis.activeMembers}
          icon={<UsersRound className="size-4" />}
          detail={`${pluralise(data.managedProjects.length, "project")} · ${kpis.onLeaveToday} on leave today`}
        />
        <StatCard
          index={1}
          label="Timesheets to review"
          value={kpis.pendingTimesheetReviews}
          icon={<ClipboardCheck className="size-4" />}
          emphasis={kpis.pendingTimesheetReviews > 0}
          detail={
            kpis.oldestSubmission ? (
              <span className="text-link">Oldest submitted {formatTimestamp(kpis.oldestSubmission)}</span>
            ) : (
              "All caught up"
            )
          }
        />
        <StatCard
          index={2}
          label="Leave requests"
          value={kpis.pendingLeaveReviews}
          icon={<TreePalm className="size-4" />}
          emphasis={kpis.pendingLeaveReviews > 0}
          detail={kpis.nextLeaveStart ? `Next starts ${formatShortDate(kpis.nextLeaveStart)}` : "No requests waiting"}
        />
        <StatCard
          index={3}
          label="Available today"
          value={kpis.availableToday}
          unit={`of ${kpis.activeMembers}`}
          icon={<UserCheck className="size-4" />}
          detail={kpis.onLeaveToday > 0 ? `${kpis.onLeaveToday} on leave` : "Everyone is in"}
          footer={
            <ProgressBar
              value={thisWeek.summary.availableMinutes}
              max={thisWeek.summary.scheduledMinutes}
              label="Team hours available this week"
              tone="ink"
            />
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <StatusDonut rows={statusRows} weekLabel={data.report.weekLabel} waitingLabel="Waiting on you" />
        <ProjectHoursCard projects={data.projects} />
        <AwayPanel />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <HoursTrendChart trend={data.trend} />
        <RecentDecisions />
      </div>
    </div>
  );
}

/** Backlog: "Who is on leave today and tomorrow" - so nobody books them by mistake. */
function AwayPanel() {
  const { data } = useManagerActions();
  const allDays = data.availability.flatMap((w) => w.members.flatMap((m) => m.days.map((d) => ({ member: m, day: d }))));
  const nextWorkingDay = [...new Set(allDays.map((x) => x.day.date))]
    .sort()
    .find((d) => d > data.today && allDays.some((x) => x.day.date === d && x.day.scheduledMinutes > 0));
  const away = (date: string | undefined) =>
    date
      ? allDays.filter(
          (x) => x.day.date === date && (x.day.state === "leave" || x.day.state === "partial_leave" || x.day.state === "pending_leave"),
        )
      : [];
  const sections = [
    { title: "Today", date: data.today, items: away(data.today) },
    { title: nextWorkingDay ? `Next working day · ${formatShortDate(nextWorkingDay)}` : "Next working day", date: nextWorkingDay, items: away(nextWorkingDay) },
  ];
  return (
    <Card aria-labelledby="away-title">
      <CardHeader id="away-title" icon={<TreePalm className="size-4" />} title="Who's away" description="Approved and requested leave" />
      <div className="flex flex-col gap-4 p-5 pt-4">
        {sections.map((s) => (
          <div key={s.title}>
            <h3 className="font-sans text-xs font-medium tracking-wide text-foreground uppercase">{s.title}</h3>
            {s.items.length === 0 ? (
              <p className="mt-1.5 text-sm text-muted-foreground">Everyone scheduled is available.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {s.items.map(({ member, day }) => (
                  <li key={member.employeeId} className="flex items-center gap-2.5">
                    <Avatar name={member.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-heading">{member.name}</span>
                      <span className="block text-xs text-foreground">
                        {day.state === "pending_leave"
                          ? "Leave requested, not yet approved"
                          : `${day.leaveType ? LEAVE_TYPE_LABEL[day.leaveType] : "On leave"}${day.portion && day.portion !== "full" ? ` (${day.portion === "am" ? "morning" : "afternoon"})` : ""}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

function RecentDecisions() {
  const { data } = useManagerActions();
  return (
    <Card aria-labelledby="decisions-title">
      <CardHeader id="decisions-title" icon={<ScrollText className="size-4" />} title="Your recent decisions" description="Recorded in the audit trail" />
      {data.recentDecisions.length === 0 ? (
        <EmptyState className="py-6" icon={<ScrollText className="size-5" />} title="No decisions yet" />
      ) : (
        <ul className="flex flex-col gap-3 p-5 pt-4">
          {data.recentDecisions.slice(0, 4).map((d) => (
            <li key={d.id} className="text-sm animate-fade">
              <p className="text-heading">{d.summary}</p>
              <p className="text-xs text-muted-foreground">{formatTimestamp(d.at)}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="px-5 pb-4">
        <Link href="/approvals" className={`${buttonClasses("ghost", "sm", "", { forLink: true })} -ml-3`}>
          Decision history <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}
