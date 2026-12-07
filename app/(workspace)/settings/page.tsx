import type { Metadata } from "next";
import { EyeOff, FlaskConical, GitBranch, ShieldCheck } from "lucide-react";
import { getEmployeeWorkspace, getSessionUser, getWorkflowConfig } from "@/lib/server/dal/workspace";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SettingsPanel } from "@/components/employee/EmployeePages";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const [user, data, workflow] = await Promise.all([getSessionUser(), getEmployeeWorkspace(), getWorkflowConfig()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="Control which tools can suggest entries, and see exactly what is collected and who can see it." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SettingsPanel data={data} />

        <Card aria-labelledby="privacy-title">
          <CardHeader id="privacy-title" icon={<EyeOff className="size-4" />} title="Who can see your time" />
          <ul className="space-y-3 p-5 pt-4 text-sm text-foreground">
            <li>
              <span className="font-medium text-heading">Drafts are private.</span> Suggestions and draft entries are visible only to you until you
              submit your week.
            </li>
            <li>
              <span className="font-medium text-heading">Project-scoped review.</span> Each project manager sees only the hours you logged on
              their project. HR may see your full week.
            </li>
            <li>
              <span className="font-medium text-heading">No automatic decisions.</span> Activity data is a memory aid. It is never used to judge
              performance or submit time on your behalf.
            </li>
            <li>
              <span className="font-medium text-heading">Minimal data.</span> Only metadata is read: meeting times, issue status changes and commit
              timestamps - never email bodies, code or diffs.
            </li>
          </ul>
        </Card>

        <Card aria-labelledby="workflow-title">
          <CardHeader
            id="workflow-title"
            icon={<GitBranch className="size-4" />}
            title="Approval workflow"
            description="Business rules still being confirmed with Surge Global are marked."
          />
          <dl className="divide-y divide-border px-5 pb-2 text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-foreground">Timesheet submission</dt>
              <dd className="text-right font-medium text-heading">Manual, by the employee</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-foreground">First review</dt>
              <dd className="text-right font-medium text-heading">Each project manager, for their project</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-foreground">HR final review</dt>
              <dd className="flex items-center gap-2">
                <span className="font-medium text-heading">{workflow.hrFinalReview ? "On" : "Off"}</span>
                <StatusBadge size="sm" tone="warning" label="Pending client confirmation" />
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-foreground">Leave approval</dt>
              <dd className="flex items-center gap-2">
                <span className="font-medium text-heading">Reporting manager</span>
                <StatusBadge size="sm" tone="warning" label="Assumption" />
              </dd>
            </div>
          </dl>
        </Card>

        {user.isDemo && (
          <Card aria-labelledby="demo-title">
            <CardHeader id="demo-title" icon={<FlaskConical className="size-4" />} title="Demo environment" />
            <div className="space-y-3 p-5 pt-4 text-sm text-foreground">
              <p>
                You are using sample data with a simulated date. Outlook, Jira and GitHub connections are simulated; no external
                service is contacted.
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                Sign-in is a demo persona picker. Production uses Microsoft 365 sign-in, with roles assigned on the server.
              </p>
              <p>Use the account menu (top right) to switch persona or reset the demo data.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
