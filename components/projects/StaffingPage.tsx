import { FolderKanban } from "lucide-react";
import type { StaffingMemberRow, StaffingOverview } from "@/lib/queries/staffing";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Feedback";
import { ProjectLabel } from "@/components/ui/Identity";
import { Chip } from "@/components/ui/StatusBadge";
import { FeatureInProgress } from "@/components/shell/FeatureInProgress";

const columns: DataTableColumn<StaffingMemberRow>[] = [
  {
    key: "person",
    header: "Person",
    cell: (m) => (
      <>
        <span className="block font-medium text-heading">{m.name}</span>
        <span className="block">{m.title}</span>
      </>
    ),
  },
  { key: "role", header: "Project role", cell: (m) => m.projectRoleLabel },
  { key: "hours", header: "Hours per week", align: "right", cell: (m) => `${m.hoursPerWeek} h` },
];

/** Features 3 and 4 starting point: read-only staffing. Assign and role flows are added here. */
export function StaffingPage({ data }: { data: StaffingOverview }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Staffing"
        description="Who works on each project, their role in it and their planned hours per week."
      />
      <FeatureInProgress feature="staffing changes">
        This view is read-only for now. Department heads will add people to their projects here (feature 3), and project
        managers will set each person&apos;s project role (feature 4).
      </FeatureInProgress>
      {data.projects.length === 0 ? (
        <Card>
          <EmptyState icon={<FolderKanban className="size-5" />} title="No projects to staff" description="Projects owned by your department or managed by you appear here." />
        </Card>
      ) : (
        data.projects.map((p) => (
          <Card key={p.id} aria-labelledby={`staffing-${p.id}`}>
            <CardHeader
              id={`staffing-${p.id}`}
              title={<ProjectLabel project={p} showCode />}
              description={`${p.departmentName} · managed by ${p.managerName} · ${p.plannedHoursPerWeek} h planned per week`}
              action={
                <>
                  {p.canAssignMembers && <Chip>You staff this project</Chip>}
                  {p.canSetRoles && <Chip>You set project roles</Chip>}
                </>
              }
            />
            <DataTable
              caption={`People on ${p.name}`}
              columns={columns}
              rows={p.members}
              rowKey={(m) => m.assignmentId}
              className="mt-3"
              empty={<p className="px-5 pt-3 pb-5 text-sm text-foreground">Nobody is assigned yet.</p>}
            />
          </Card>
        ))
      )}
    </div>
  );
}
