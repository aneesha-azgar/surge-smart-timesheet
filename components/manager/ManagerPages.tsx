"use client";

import { ScrollText, Table } from "lucide-react";
import type { ManagerWorkspace } from "@/lib/queries/views";
import { formatTimestamp } from "@/lib/domain/dates";
import { formatHours } from "@/lib/domain/format";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { ProjectLabel } from "@/components/ui/Identity";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApprovalQueue } from "./ApprovalQueue";
import { ManagerActionsProvider } from "./ManagerActions";
import { ProjectHoursChart } from "./ProjectHoursChart";
import { TeamAvailabilityGrid } from "./TeamAvailabilityGrid";

export function ApprovalsPage({ data }: { data: ManagerWorkspace }) {
  return (
    <ManagerActionsProvider data={data}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Approvals"
          description={
            data.hrFinalReview
              ? "Review your projects' part of each timesheet and decide leave for your direct reports. HR final review follows (pending client confirmation)."
              : "Review your projects' part of each timesheet and decide leave for your direct reports."
          }
        />
        <ApprovalQueue standalone />
        <Card aria-labelledby="history-title">
          <CardHeader id="history-title" icon={<ScrollText className="size-4" />} title="Decision history" description="Your recent approvals, change requests, leave decisions and reminders." />
          {data.recentDecisions.length === 0 ? (
            <EmptyState icon={<ScrollText className="size-5" />} title="No decisions recorded yet" />
          ) : (
            <ul className="divide-y divide-border px-5 pb-2">
              {data.recentDecisions.map((d) => (
                <li key={d.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm text-heading">{d.summary}</span>
                  <span className="shrink-0 text-xs text-foreground">{formatTimestamp(d.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </ManagerActionsProvider>
  );
}

export function TeamPage({ data }: { data: ManagerWorkspace }) {
  return (
    <ManagerActionsProvider data={data}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Team availability"
          description="Availability, approved and requested leave, and allocations to your projects - before you assign new work."
        />
        <TeamAvailabilityGrid />
      </div>
    </ManagerActionsProvider>
  );
}

const STATUS_LABEL = {
  submitted: { label: "Submitted", tone: "info" },
  changes_requested: { label: "Changes requested", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  draft: { label: "Not submitted", tone: "neutral" },
  not_submitted: { label: "Not submitted", tone: "neutral" },
} as const;

export function ReportsPage({ data }: { data: ManagerWorkspace }) {
  const projects = data.managedProjects;
  const totals = Object.fromEntries(projects.map((p) => [p.id, data.report.rows.reduce((s, r) => s + (r.perProject[p.id] ?? 0), 0)]));
  return (
    <ManagerActionsProvider data={data}>
      <div className="flex flex-col gap-6">
        <PageHeader title="Reports" description="Planned versus recorded hours for your projects. Figures describe time records, not individual performance." />
        <ProjectHoursChart projects={data.projects} />
        <Card aria-labelledby="hours-title">
          <CardHeader
            id="hours-title"
            icon={<Table className="size-4" />}
            title="Hours by person and project"
            description={`${data.report.weekLabel} · submitted and approved timesheets only`}
          />
          <div className="overflow-x-auto px-5 pt-4 pb-5">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
              <caption className="sr-only">Hours by team member and project for {data.report.weekLabel}</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-foreground">
                  <th scope="col" className="py-2 font-medium">Team member</th>
                  {projects.map((p) => (
                    <th key={p.id} scope="col" className="py-2 text-right font-medium">
                      <ProjectLabel project={p} className="justify-end" />
                    </th>
                  ))}
                  <th scope="col" className="py-2 text-right font-medium">Total</th>
                  <th scope="col" className="py-2 pl-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.report.rows.map((r) => {
                  const status = STATUS_LABEL[r.status];
                  return (
                    <tr key={r.employeeId} className="border-b border-border">
                      <th scope="row" className="py-2.5 text-left font-medium text-heading">{r.name}</th>
                      {projects.map((p) => (
                        <td key={p.id} className="py-2.5 text-right text-heading tabular-nums">
                          {r.perProject[p.id] ? formatHours(r.perProject[p.id]!) : "–"}
                        </td>
                      ))}
                      <td className="py-2.5 text-right font-medium text-heading tabular-nums">{r.total ? formatHours(r.total) : "–"}</td>
                      <td className="py-2.5 pl-4">
                        <StatusBadge size="sm" tone={status.tone} label={status.label} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="pt-2.5 text-left font-medium text-heading">Total</th>
                  {projects.map((p) => (
                    <td key={p.id} className="pt-2.5 text-right font-medium text-heading tabular-nums">{formatHours(totals[p.id] ?? 0)}</td>
                  ))}
                  <td className="pt-2.5 text-right font-display font-semibold text-heading tabular-nums">
                    {formatHours(Object.values(totals).reduce((s, v) => s + v, 0))}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              Unsubmitted weeks show no hours: draft timesheets belong to the employee until they submit them.
            </p>
          </div>
        </Card>
      </div>
    </ManagerActionsProvider>
  );
}
