"use client";

import { Pencil, Plus } from "lucide-react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { formatLongDate } from "@/lib/domain/dates";
import { formatHours } from "@/lib/domain/format";
import { LEAVE_PORTION_LABEL, LEAVE_TYPE_LABEL } from "@/lib/domain/leave";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/LegacyButton";
import { ProjectLabel, SourceBadge } from "@/components/ui/identity";
import { Callout } from "@/components/ui/feedback";
import type { EntryDialogPayload } from "./entry-dialog";

export interface DayDetailPayload {
  date: string;
  projectId?: string;
}

export function DayDetailDialog({
  open,
  onClose,
  payload,
  data,
  onOpenEntry,
}: {
  open: boolean;
  onClose: () => void;
  payload: DayDetailPayload | null;
  data: EmployeeWorkspace;
  onOpenEntry: (payload: EntryDialogPayload) => void;
}) {
  if (!payload) return null;
  const entries = data.entries.filter(
    (e) => e.date === payload.date && (!payload.projectId || e.projectId === payload.projectId),
  );
  const day = data.summary.days.find((d) => d.date === payload.date);
  const project = payload.projectId ? data.projects.find((p) => p.id === payload.projectId) : null;
  const total = entries.reduce((s, e) => s + e.minutes, 0);
  const editable = data.timesheet.editable;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={formatLongDate(payload.date)}
      description={project ? `${project.name} · ${formatHours(total)}` : `${formatHours(total)} recorded`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {editable && (
            <Button
              variant="dark"
              icon={<Plus className="size-4" aria-hidden />}
              onClick={() => {
                onClose();
                onOpenEntry({ mode: "add", date: payload.date, projectId: payload.projectId });
              }}
            >
              Add time to this day
            </Button>
          )}
        </>
      }
    >
      {day?.approvedLeave && (
        <Callout tone="info" className="mb-3" title={`${LEAVE_TYPE_LABEL[day.approvedLeave.type]} · ${LEAVE_PORTION_LABEL[day.approvedLeave.portion]}`}>
          {day.recordedMinutes > 0
            ? "You were on approved leave and also recorded work. Both records are kept."
            : "Approved leave - no work is expected."}
        </Callout>
      )}
      {entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-text-body">No time recorded{project ? " for this project" : ""} on this day.</p>
      ) : (
        <ul className="divide-y divide-hairline rounded-btn border border-hairline">
          {entries.map((entry) => {
            const entryProject = data.projects.find((p) => p.id === entry.projectId);
            return (
              <li key={entry.id} className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{entry.taskLabel}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    {entryProject && !project && <ProjectLabel project={entryProject} />}
                    {entry.source ? <SourceBadge source={entry.source} /> : <span>Manual entry</span>}
                  </div>
                  {entry.note && <p className="mt-1 text-sm text-text-body">{entry.note}</p>}
                </div>
                <span className="shrink-0 text-sm font-medium text-ink tabular-nums">{formatHours(entry.minutes)}</span>
                {editable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Pencil className="size-3.5" aria-hidden />}
                    onClick={() => {
                      onClose();
                      onOpenEntry({ mode: "edit", entry });
                    }}
                    aria-label={`Edit ${entry.taskLabel}`}
                  >
                    Edit
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!editable && (
        <p className="mt-3 text-sm text-text-body">This week is submitted, so entries are locked until a reviewer requests changes.</p>
      )}
    </Dialog>
  );
}
