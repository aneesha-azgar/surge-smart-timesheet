import Link from "next/link";
import { ArrowRight, Building2, ClipboardCheck, EyeOff, TreePalm, UserRoundX, UsersRound, Workflow } from "lucide-react";
import type { DepartmentWorkspace } from "@/lib/queries/department";
import { greetingFor } from "@/lib/domain/clock";
import { formatHours, pluralise } from "@/lib/domain/format";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { Avatar, ProjectLabel } from "@/components/ui/Identity";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ProjectHoursChart } from "@/components/manager/ProjectHoursChart";

/** "Engineering and Quality" */
function departmentNames(data: DepartmentWorkspace): string {
  const names = data.departments.map((d) => d.name);
  return names.length <= 1 ? (names[0] ?? "your department") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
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
        title={`${greetingFor()}, ${data.viewer.firstName}`}
        description={`Here's how ${departmentNames(data)} ${data.departments.length > 1 ? "are" : "is"} doing this week.`}
        actions={
          <>
            <Link href="/staffing" className={buttonClasses("outline", "md", "", { forLink: true })}>
              <Workflow className="size-4" aria-hidden />
              Staffing
            </Link>
            <Link href="/approvals" className={buttonClasses("dark", "md", "", { forLink: true })}>
              <ClipboardCheck className="size-4" aria-hidden />
              Open approvals
            </Link>
          </>
        }
      />

      <p className="-mt-2 flex items-start gap-2 text-sm text-foreground animate-enter">
        <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
        You see people and projects in the departments you head. Hours appear only once a timesheet is submitted.
      </p>

      <section aria-label="Department overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="People in your departments"
          value={kpis.people}
          icon={<UsersRound className="size-4" />}
          detail={data.departments.map((d) => `${d.name} ${d.memberCount}`).join(" · ")}
        />
        <StatCard
          index={1}
          label="Timesheets submitted"
          value={kpis.submitted}
          unit={`of ${kpis.people}`}
          icon={<ClipboardCheck className="size-4" />}
          emphasis={kpis.submitted < kpis.people}
          detail={`Week of ${data.reviewWeek.weekLabel}`}
          footer={<ProgressBar value={kpis.submitted} max={kpis.people} label="Timesheets submitted" tone="ink" />}
        />
        <StatCard
          index={2}
          label="Away today"
          value={kpis.awayToday}
          icon={<TreePalm className="size-4" />}
          detail={kpis.awayToday === 0 ? "Everyone is in" : "See who's away below"}
        />
        <StatCard
          index={3}
          label="Not on a project"
          value={kpis.notOnAProject}
          icon={<UserRoundX className="size-4" />}
          emphasis={kpis.notOnAProject > 0}
          detail={kpis.notOnAProject === 0 ? "Everyone is assigned" : "Assign them from Staffing"}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <TimesheetStatusCard data={data} />
        <div className="flex flex-col gap-6">
          <AwayCard data={data} />
          <UnassignedCard data={data} />
        </div>
      </div>

      <StaffingCard data={data} />
      <ProjectHoursChart projects={data.projects} />
    </div>
  );
}

/** Feature 8 context: where each person's timesheet is for the review week. */
function TimesheetStatusCard({ data }: { data: DepartmentWorkspace }) {
  const { kpis } = data;
  return (
    <Card aria-labelledby="dept-timesheets-title">
      <CardHeader
        id="dept-timesheets-title"
        icon={<ClipboardCheck className="size-4" />}
        title="Timesheets"
        description={`Week of ${data.reviewWeek.weekLabel} · ${kpis.approved} approved, ${kpis.awaitingProjectReview} with project managers`}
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
          {data.timesheets.map((row) => (
            <li key={row.employeeId} className="flex flex-col gap-2 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={row.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-heading">{row.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {row.title} · {row.departmentName}
                  </span>
                </span>
                <span className="text-sm text-foreground">
                  {row.recordedMinutes === null ? (
                    <span className="text-muted-foreground">Not submitted</span>
                  ) : (
                    <>
                      <span className="font-medium text-heading">{formatHours(row.recordedMinutes)}</span> of{" "}
                      {formatHours(row.expectedMinutes)}
                    </>
                  )}
                </span>
                <StatusBadge tone={row.status.tone} label={row.status.label} size="sm" />
              </div>
              {row.waitingOn.length > 0 && (
                <p className="pl-10 text-xs text-foreground">
                  Waiting on{" "}
                  {row.waitingOn.map((w, i) => (
                    <span key={w.project.id}>
                      {i > 0 && ", "}
                      {w.reviewerName} ({w.project.name})
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Who is away today. Leave types stay private: only the deciding manager sees them. */
function AwayCard({ data }: { data: DepartmentWorkspace }) {
  return (
    <Card aria-labelledby="dept-away-title">
      <CardHeader id="dept-away-title" icon={<TreePalm className="size-4" />} title="Away today" description="Approved and requested leave" />
      {data.away.length === 0 ? (
        <p className="px-5 pt-3 pb-5 text-sm text-muted-foreground">Everyone scheduled is in today.</p>
      ) : (
        <ul className="flex flex-col gap-2 p-5 pt-4">
          {data.away.map((a) => (
            <li key={a.employeeId} className="flex items-center gap-2.5">
              <Avatar name={a.name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-heading">{a.name}</span>
                <span className="block text-xs text-foreground">
                  {a.state === "away" ? "On leave" : "Leave requested, not yet approved"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Feature 3: people who are not on any project yet. */
function UnassignedCard({ data }: { data: DepartmentWorkspace }) {
  return (
    <Card aria-labelledby="dept-unassigned-title">
      <CardHeader
        id="dept-unassigned-title"
        icon={<UserRoundX className="size-4" />}
        title="Not on a project"
        description="People you can assign to a project"
      />
      {data.unassigned.length === 0 ? (
        <p className="px-5 pt-3 pb-5 text-sm text-muted-foreground">Everyone in your departments is on a project.</p>
      ) : (
        <ul className="flex flex-col gap-2 p-5 pt-4">
          {data.unassigned.map((u) => (
            <li key={u.employeeId} className="flex items-center gap-2.5">
              <Avatar name={u.name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-heading">{u.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{u.title}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="px-5 pb-4">
        <Link href="/staffing" className={`${buttonClasses("ghost", "sm", "", { forLink: true })} -ml-3`}>
          Go to Staffing <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}

/** The departments' projects: who manages them, how many people and planned hours. */
function StaffingCard({ data }: { data: DepartmentWorkspace }) {
  return (
    <Card aria-labelledby="dept-staffing-title">
      <CardHeader
        id="dept-staffing-title"
        icon={<Building2 className="size-4" />}
        title="Your departments' projects"
        description="Planned weekly hours from current assignments"
      />
      {data.staffing.length === 0 ? (
        <EmptyState icon={<Building2 className="size-5" />} title="No projects yet" description="Your departments don't own any projects." />
      ) : (
        <div className="overflow-x-auto px-5 pb-4">
          <table className="w-full min-w-[520px] text-sm">
            <caption className="sr-only">Projects owned by your departments</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th scope="col" className="py-3 pr-3 font-medium">Project</th>
                <th scope="col" className="py-3 pr-3 font-medium">Project manager</th>
                <th scope="col" className="py-3 pr-3 text-right font-medium">People</th>
                <th scope="col" className="py-3 pr-3 text-right font-medium">Planned / week</th>
                <th scope="col" className="py-3 font-medium">Project roles</th>
              </tr>
            </thead>
            <tbody>
              {data.staffing.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-b-0">
                  <td className="py-3 pr-3 font-medium text-heading">
                    <ProjectLabel project={p} />
                  </td>
                  <td className="py-3 pr-3 text-foreground">{p.managerName}</td>
                  <td className="py-3 pr-3 text-right text-foreground">{p.memberCount}</td>
                  <td className="py-3 pr-3 text-right text-foreground">{p.plannedHoursPerWeek}h</td>
                  <td className="py-3">
                    {p.rolesNotSet === 0 ? (
                      <StatusBadge tone="success" label="All set" size="sm" />
                    ) : (
                      <StatusBadge tone="warning" label={`${pluralise(p.rolesNotSet, "role")} not set`} size="sm" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
