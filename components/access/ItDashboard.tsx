import Link from "next/link";
import { CircleCheckBig, Inbox, KeyRound, Plug, X } from "lucide-react";
import type { AccessRequestList } from "@/lib/queries/access";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { ACTIVITY_SOURCES } from "@/lib/domain/enums";
import { formatTimestamp } from "@/lib/domain/dates";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { SOURCE_META, SourceIcon } from "@/components/ui/Identity";
import { StatCard } from "@/components/ui/StatCard";
import { BarListCard } from "@/components/department/BarListCard";
import { ProjectSplitCard } from "@/components/employee/ProjectSplitCard";
import { WeekByDayCard } from "@/components/employee/WeekByDayCard";

/** IT admin home (feature 6 context): connector access requests at a glance, plus my own week. */
export function ItDashboard({ access, me }: { access: AccessRequestList; me: EmployeeWorkspace }) {
  const { requests } = access;
  const count = (status: string) => requests.filter((r) => r.status === status).length;
  const pending = requests
    .filter((r) => r.status === "pending")
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
  const connectorsInUse = ACTIVITY_SOURCES.filter((s) => requests.some((r) => r.connector === s && r.status === "approved"));

  const byConnector = ACTIVITY_SOURCES.map((s) => {
    const forSource = requests.filter((r) => r.connector === s);
    return {
      label: SOURCE_META[s].label,
      value: forSource.length,
      note: `${forSource.filter((r) => r.status === "pending").length} pending`,
    };
  });
  const byStatus = [
    { label: "Approved", value: count("approved") },
    { label: "Pending", value: count("pending") },
    { label: "Rejected", value: count("rejected") },
    { label: "Cancelled", value: count("cancelled") },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome ${me.viewer.firstName}!`}
        description="Connector access for Outlook, Jira and GitHub"
        actions={
          <Link href="/access-requests" className={buttonClasses("primary", "md", "", { forLink: true })}>
            <KeyRound className="size-4" aria-hidden />
            Review requests
          </Link>
        }
      />

      <section aria-label="Access overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Pending requests"
          value={pending.length}
          icon={<Inbox className="size-4" />}
          emphasis={pending.length > 0}
          detail={
            pending[0] ? <span className="text-link">Oldest {formatTimestamp(pending[0].requestedAt)}</span> : "All caught up"
          }
        />
        <StatCard
          index={1}
          label="Approved"
          value={count("approved")}
          icon={<CircleCheckBig className="size-4" />}
          detail="People connected so far"
        />
        <StatCard
          index={2}
          label="Rejected"
          value={count("rejected")}
          icon={<X className="size-4" />}
          detail={`${count("cancelled")} cancelled by the requester`}
        />
        <StatCard
          index={3}
          label="Connectors in use"
          value={connectorsInUse.length}
          unit={`of ${ACTIVITY_SOURCES.length}`}
          icon={<Plug className="size-4" />}
          detail={connectorsInUse.map((s) => SOURCE_META[s].label).join(" · ") || "None yet"}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <BarListCard id="it-connectors-title" title="Requests by connector" icon={<Plug className="size-4" />} rows={byConnector} />
        <BarListCard id="it-status-title" title="Requests by status" icon={<KeyRound className="size-4" />} rows={byStatus} />
        <Card aria-labelledby="it-waiting-title">
          <CardHeader
            id="it-waiting-title"
            icon={<Inbox className="size-4" />}
            title="Waiting for you"
            action={
              <Link href="/access-requests" className="text-sm font-medium text-link underline-offset-2 hover:underline">
                All requests
              </Link>
            }
          />
          {pending.length === 0 ? (
            <p className="px-5 pt-3 pb-5 text-sm text-muted-foreground">No requests waiting.</p>
          ) : (
            <ul className="divide-y divide-border px-5 pb-2">
              {pending.slice(0, 4).map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <SourceIcon source={r.connector} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-heading">
                      {SOURCE_META[r.connector].label} · {r.projectName}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      For {r.employeeName} · asked by {r.requestedByName}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-pill bg-chart-accent-tint px-2.5 py-0.5 text-xs font-semibold text-link">Pending</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WeekByDayCard summary={me.summary} today={me.today} />
        <ProjectSplitCard rows={me.rows} projects={me.projects} />
      </div>
    </div>
  );
}