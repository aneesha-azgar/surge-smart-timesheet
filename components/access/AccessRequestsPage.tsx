import { KeyRound } from "lucide-react";
import type { AccessRequestList, AccessRequestRow } from "@/lib/queries/access";
import { formatTimestamp } from "@/lib/domain/dates";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Feedback";
import { ProjectLabel, SourceBadge } from "@/components/ui/Identity";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FeatureInProgress } from "@/components/shell/FeatureInProgress";

const columns: DataTableColumn<AccessRequestRow>[] = [
  {
    key: "employee",
    header: "For",
    cell: (r) => (
      <>
        <span className="block font-medium text-heading">{r.employeeName}</span>
        <span className="mt-1 block max-w-xs">{r.justification}</span>
      </>
    ),
  },
  {
    key: "connector",
    header: "Connector",
    cell: (r) => (
      <span className="flex flex-col items-start gap-1">
        <SourceBadge source={r.connector} />
        {r.scope && <span className="font-mono text-xs">{r.scope}</span>}
      </span>
    ),
  },
  {
    key: "project",
    header: "Project",
    hideBelow: "lg",
    cell: (r) => <ProjectLabel project={{ name: r.projectName, code: r.projectCode, colour: r.projectColour }} />,
  },
  {
    key: "requested",
    header: "Requested",
    hideBelow: "xl",
    cell: (r) => (
      <>
        <span className="block">{r.requestedByName}</span>
        <span className="block text-xs">{formatTimestamp(r.requestedAt)}</span>
      </>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (r) => (
      <span className="flex flex-col items-start gap-1">
        <StatusBadge tone={r.statusView.tone} label={r.statusView.label} size="sm" />
        {r.decidedByName && <span className="text-xs">by {r.decidedByName}</span>}
        {r.decisionNote && <span className="max-w-48 text-xs">{r.decisionNote}</span>}
      </span>
    ),
  },
];

/** Features 5 and 6 starting point: read-only list. Request and decision flows are added here. */
export function AccessRequestsPage({ data }: { data: AccessRequestList }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Access requests"
        description={
          data.isItView
            ? "Requests from project managers to connect people to Outlook, Jira or GitHub. Approved access lets that source suggest timesheet entries."
            : "Connector access you have requested for people on your projects."
        }
      />
      <FeatureInProgress feature="requesting and deciding access">
        This list is read-only for now. Project managers will request access here (feature 5), and IT will approve or
        reject it (feature 6).
      </FeatureInProgress>
      <Card aria-labelledby="requests-title">
        <CardHeader
          id="requests-title"
          icon={<KeyRound className="size-4" />}
          title={data.isItView ? "All requests" : "Your requests"}
          description={`${data.pendingCount} pending · ${data.requests.length} in total`}
        />
        <DataTable
          caption="Connector access requests"
          columns={columns}
          rows={data.requests}
          rowKey={(r) => r.id}
          className="mt-3"
          empty={<EmptyState icon={<KeyRound className="size-5" />} title="No access requests yet" />}
        />
      </Card>
    </div>
  );
}
