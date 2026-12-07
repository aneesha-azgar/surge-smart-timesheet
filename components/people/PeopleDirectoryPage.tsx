import { UsersRound } from "lucide-react";
import type { PeopleDirectory, PersonRow } from "@/lib/queries/people";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FeatureInProgress } from "@/components/shell/FeatureInProgress";

const columns: DataTableColumn<PersonRow>[] = [
  {
    key: "name",
    header: "Name",
    cell: (p) => (
      <>
        <span className="block font-medium whitespace-nowrap text-heading">{p.name}</span>
        <span className="block text-xs whitespace-nowrap">{p.email}</span>
      </>
    ),
  },
  { key: "title", header: "Job title", cell: (p) => p.title, hideBelow: "xl" },
  { key: "department", header: "Department", cell: (p) => p.departmentName },
  { key: "manager", header: "Reports to", cell: (p) => p.managerName ?? "No one", hideBelow: "xl" },
  { key: "roles", header: "Roles", cell: (p) => p.roleLabel },
  { key: "status", header: "Status", cell: (p) => <StatusBadge tone={p.status.tone} label={p.status.label} size="sm" /> },
];

/** Feature 2 starting point: read-only directory. Create and edit flows are added here. */
export function PeopleDirectoryPage({ data }: { data: PeopleDirectory }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="People"
        description="Employee profiles. Sign-in matches each person by their work email, and their roles decide what they can see."
      />
      <FeatureInProgress feature="creating and editing profiles">
        This list is read-only for now. HR will create profiles and edit them here (feature 2).
      </FeatureInProgress>
      <Card aria-labelledby="people-title">
        <CardHeader
          id="people-title"
          icon={<UsersRound className="size-4" />}
          title="Everyone"
          description={`${data.people.length} people in ${data.departments.length} departments`}
        />
        <DataTable caption="Employee profiles" columns={columns} rows={data.people} rowKey={(p) => p.id} className="mt-3" />
      </Card>
    </div>
  );
}
