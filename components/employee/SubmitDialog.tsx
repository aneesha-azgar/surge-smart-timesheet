"use client";

import { useState, useTransition } from "react";
import { CalendarX, Info, ListChecks, TreePalm } from "lucide-react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { formatShortDate, formatWeekRange } from "@/lib/domain/dates";
import { formatHours, pluralise } from "@/lib/domain/format";
import { LEAVE_TYPE_LABEL } from "@/lib/domain/leave";
import { submitTimesheetAction } from "@/lib/server/actions/timesheet";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Checkbox } from "@/components/ui/Checkbox";
import { Textarea } from "@/components/ui/Textarea";
import { Callout } from "@/components/ui/Feedback";
import { ProjectLabel } from "@/components/ui/Identity";
import { useToast } from "@/components/ui/Toast";

export function SubmitDialog({ open, onClose, data }: { open: boolean; onClose: () => void; data: EmployeeWorkspace }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Review and submit your week"
      description={`${formatWeekRange(data.weekStart)} · Nothing is submitted until you confirm.`}
    >
      <SubmitForm data={data} onDone={onClose} />
    </Dialog>
  );
}

function SubmitForm({ data, onDone }: { data: EmployeeWorkspace; onDone: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState(data.timesheet.employeeNote);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const { summary } = data;
  const shortfall = summary.expectedMinutes - summary.recordedMinutes;
  const missingDays = summary.days.filter((d) => d.expectedMinutes > 0 && d.recordedMinutes === 0);
  const leaveWorkDays = summary.days.filter((d) => d.workedOnLeave);
  const leaveDays = summary.days.filter((d) => d.approvedLeave);

  const submit = () =>
    startTransition(async () => {
      setError(null);
      const result = await submitTimesheetAction({ weekStart: data.weekStart, confirmed, note });
      if (result.ok) {
        toast.show(result.message);
        onDone();
      } else {
        setError(result.error);
      }
    });

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="rounded-control border border-border">
          <table className="w-full text-sm">
            <caption className="sr-only">Hours by project</caption>
            <thead>
              <tr className="border-b border-border bg-muted text-left text-xs text-foreground">
                <th scope="col" className="px-3 py-2 font-medium">Project</th>
                <th scope="col" className="px-3 py-2 font-medium">Reviewed by</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Hours</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => {
                const project = data.projects.find((p) => p.id === row.projectId);
                const reviewer = data.reviewers.find((r) => r.projectId === row.projectId)?.reviewerName;
                return (
                  <tr key={row.projectId} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 text-heading">{project ? <ProjectLabel project={project} /> : row.projectId}</td>
                    <td className="px-3 py-2 text-foreground">{reviewer ?? "-"}</td>
                    <td className="px-3 py-2 text-right font-medium text-heading tabular-nums">{formatHours(row.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="rounded-control border border-border p-4">
          <p className="text-sm text-foreground">Recorded</p>
          <p className="font-display text-kpi font-semibold text-heading">{formatHours(summary.recordedMinutes)}</p>
          <p className="text-sm text-muted-foreground">of {formatHours(summary.expectedMinutes)} expected</p>
          {leaveDays.length > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Expected hours exclude {formatHours(summary.approvedLeaveMinutes)} of approved leave.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {data.pending.count > 0 && (
          <Callout tone="warning" icon={<ListChecks className="size-4" />} title={`${pluralise(data.pending.count, "suggestion")} not reviewed`}>
            Unreviewed suggestions are not included. Review them first if they represent work you did.
          </Callout>
        )}
        {shortfall > 0 && (
          <Callout tone="warning" icon={<Info className="size-4" />} title={`${formatHours(shortfall)} below your expected hours`}>
            {missingDays.length > 0
              ? `No time recorded on ${missingDays.map((d) => formatShortDate(d.date)).join(", ")}. `
              : ""}
            You can still submit - add a note if the difference is expected.
          </Callout>
        )}
        {leaveWorkDays.map((d) => (
          <Callout key={d.date} tone="info" icon={<TreePalm className="size-4" />} title={`Work recorded during approved leave on ${formatShortDate(d.date)}`}>
            {formatHours(d.recordedMinutes)} recorded alongside your {LEAVE_TYPE_LABEL[d.approvedLeave!.type].toLowerCase()}. Both records are kept and
            shown to reviewers.
          </Callout>
        ))}
        {summary.days.some((d) => d.workedOutsideSchedule) && (
          <Callout tone="info" icon={<CalendarX className="size-4" />} title="Work recorded outside your schedule">
            Weekend or non-scheduled hours stay visible to your reviewers.
          </Callout>
        )}
      </div>

      <Textarea
        id="submit-note"
        label="Note for reviewers"
        optional
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="e.g. Friday afternoon spent on interview panel"
      />

      <div className="rounded-control border border-border bg-muted p-4">
        <Checkbox
          id="submit-confirm"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          label="I confirm these entries reflect the work I actually did."
          description="Suggested activities were reviewed by me. Activity signals from Jira or GitHub are not treated as proof of time worked."
        />
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button size="md" variant="outline" onClick={onDone} disabled={pending}>
          Keep editing
        </Button>
        <Button size="md" variant="primary" onClick={submit} loading={pending} disabled={!confirmed || summary.recordedMinutes === 0}>
          Submit timesheet
        </Button>
      </div>
    </div>
  );
}
