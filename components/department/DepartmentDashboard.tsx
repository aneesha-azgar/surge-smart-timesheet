import Link from "next/link";
import { ArrowRight, CircleAlert, ClipboardCheck, Clock, TreePalm, UsersRound } from "lucide-react";
import type { DepartmentTimesheetRow, DepartmentWorkspace } from "@/lib/queries/department";
import { formatHours, percent, pluralise } from "@/lib/domain/format";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { Avatar } from "@/components/ui/Identity";
import { StatCard } from "@/components/ui/StatCard";
import { HoursTrendChart } from "./HoursTrendChart";
import { ProjectHoursCard } from "./ProjectHoursCard";
import { StatusDonut } from "./StatusDonut";

/** "Engineering and Quality" */
function departmentNames(data: DepartmentWorkspace): string {
  const names = data.departments.map((d) => d.name);
  return names.length <= 1 ? (names[0] ?? "Your department") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** "▲ 1 more than last week" */
function comparedToLastWeek(now: number, before: number): string {
  if (now === before) return "Same as last week";
  return now > before ? `▲ ${now - before} more than last week` : `▼ ${before - now} fewer than last week`;
}

/**
 * Home dashboard for a department head. Read-only: decisions happen on the
 * pages it links to (Approvals for feature 8, Staffing for feature 3).
 */
export function DepartmentDashboard({ data }: { data: DepartmentWorkspace }) {
  const { kpis } = data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome ${data.viewer.firstName}!`}
        description={`${departmentNames(data)} · reviewing week of ${data.reviewWeek.weekLabel}`}
        actions={
          <Link href="/approvals" className={buttonClasses("primary", "md", "", { forLink: true })}>
            <ClipboardCheck className="size-4" aria-hidden />
            Open approvals
          </Link>
        }
      />

      <section aria-label="Department overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="People"
          value={kpis.people}
          icon={<UsersRound className="size-4" />}
          detail={`${pluralise(data.projects.length, "project")} · ${kpis.awayToday} away today`}
        />
        <StatCard
          index={1}
          label="Timesheets submitted"
          value={kpis.submitted}
          unit={`of ${kpis.people}`}
          icon={<ClipboardCheck className="size-4" />}
          detail={comparedToLastWeek(kpis.submitted, kpis.submittedLastWeek)}
        />
        <StatCard
          index={2}
          label="Hours logged"
          value={formatHours(kpis.loggedMinutes)}
          icon={<Clock className="size-4" />}
          detail={`${percent(kpis.loggedMinutes, kpis.expectedMinutes)}% of ${formatHours(kpis.expectedMinutes)} expected`}
        />
        <StatCard
          index={3}
          label="Need your action"
          value={kpis.needsAction}
          icon={<CircleAlert className="size-4" />}
          emphasis={kpis.needsAction > 0}
          detail={
            kpis.needsAction === 0 ? (
              "All caught up"
            ) : (
              <span className="text-link">
                {kpis.people - kpis.submitted} not submitted · {kpis.notOnAProject} not on a project
              </span>
            )
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <StatusDonut rows={data.timesheets} weekLabel={data.reviewWeek.weekLabel} />
        <ProjectHoursCard projects={data.projects} />
        <AwayCard data={data} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <HoursTrendChart trend={data.trend} />
        <TeamCard data={data} />
      </div>
    </div>
  );
}

/** Surge-only status chip. The text always says the status, so colour is never the only clue. */
const CHIP: Record<DepartmentTimesheetRow["statusCode"], { label: string; className: string }> = {
  approved: { label: "✓ Approved", className: "bg-panel text-panel-foreground" },
  submitted: { label: "With PM", className: "border border-border bg-card text-heading" },
  changes_requested: { label: "! Sent back", className: "bg-chart-accent-tint text-link" },
  draft: { label: "! Draft", className: "bg-chart-accent-tint text-link" },
  not_started: { label: "! Not started", className: "bg-chart-accent-tint text-link" },
};

/** Feature 8 context, short version: each person, their hours and where their timesheet is. */
function TeamCard({ data }: { data: DepartmentWorkspace }) {
  return (
    <Card aria-labelledby="dept-team-title">
      <CardHeader
        id="dept-team-title"
        icon={<UsersRound className="size-4" />}
        title="Team"
        description={`Week of ${data.reviewWeek.weekLabel}`}
        action={
          <Link href="/approvals" className={buttonClasses("ghost", "sm", "", { forLink: true })}>
            Approvals <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      {data.timesheets.length === 0 ? (
        <EmptyState icon={<UsersRound className="size-5" />} title="No one in your departments yet" />
      ) : (
        <ul className="divide-y divide-border px-5 pb-2">
          {data.timesheets.map((row) => {
            const chip = CHIP[row.statusCode];
            return (
              <li key={row.employeeId} className="flex items-center gap-3 py-3">
                <Avatar name={row.name} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-heading">{row.name}</span>
                <span className="text-sm text-muted-foreground">
                  {row.recordedMinutes === null ? "—" : formatHours(row.recordedMinutes)}
                </span>
                <span className={`w-24 shrink-0 rounded-pill py-0.5 text-center text-xs font-semibold ${chip.className}`}>
                  {chip.label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Who is away today. Leave types stay private: only the deciding manager sees them. */
function AwayCard({ data }: { data: DepartmentWorkspace }) {
  return (
    <Card aria-labelledby="dept-away-title">
      <CardHeader id="dept-away-title" icon={<TreePalm className="size-4" />} title="Away today" />
      {data.away.length === 0 ? (
        <p className="px-5 pt-3 pb-5 text-sm text-muted-foreground">Everyone is in today.</p>
      ) : (
        <ul className="flex flex-col gap-3 p-5 pt-4">
          {data.away.map((a) => (
            <li key={a.employeeId} className="flex items-center gap-2.5">
              <Avatar name={a.name} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-heading">{a.name}</span>
              <span
                className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${
                  a.state === "away" ? "bg-chart-accent-tint text-link" : "bg-accent text-heading"
                }`}
              >
                {a.state === "away" ? "On leave" : "Requested"}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="px-5 pb-4">
        <Link href="/calendar" className={`${buttonClasses("ghost", "sm", "", { forLink: true })} -ml-3`}>
          Calendar <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}