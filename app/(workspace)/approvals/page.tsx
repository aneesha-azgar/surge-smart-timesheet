import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { hasPermission } from "@/lib/auth/permissions";
import { getManagerWorkspace, getSessionUser } from "@/lib/server/dal/workspace";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { Card, PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { ApprovalsPage } from "@/components/manager/ManagerPages";
import { FeatureInProgress } from "@/components/shell/FeatureInProgress";

export const metadata: Metadata = { title: "Approvals" };

export default async function Page() {
  const data = await getManagerWorkspace();
  if (data) return <ApprovalsPage data={data} />;

  // Feature 8: department heads approve their department's timesheets.
  const user = await getSessionUser();
  if (hasPermission(user, "timesheet:approve")) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Approvals" description="Timesheets from your department, waiting for your decision." />
        <FeatureInProgress feature="department approvals">
          Department heads will approve or return their department&apos;s timesheets here (feature 8).
        </FeatureInProgress>
        <Card>
          <EmptyState icon={<ClipboardCheck className="size-5" />} title="Nothing to approve yet" />
        </Card>
      </div>
    );
  }
  return <AccessDenied area="Approvals" audience="project managers and department heads" />;
}
