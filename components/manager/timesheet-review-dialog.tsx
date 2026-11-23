"use client";

import { useState, useTransition } from "react";
import { Check, EyeOff, Info, MessageSquare, TreePalm } from "lucide-react";
import type { TimesheetReviewView } from "@/lib/queries/views";
import { formatShortDate, formatTimestamp, formatWeekday } from "@/lib/domain/dates";
import { formatHours, formatHoursNumber } from "@/lib/domain/format";
import { reviewTimesheetAction } from "@/lib/server/actions";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/LegacyButton";
import { Field, Textarea } from "@/components/ui/field";
import { Callout } from "@/components/ui/feedback";
import { Avatar, ProjectLabel, SourceBadge } from "@/components/ui/identity";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/components/ui/cn";

export function TimesheetReviewDialog({
  open,
  onClose,
  review,
  hrFinalReview,
}: {
  open: boolean;
  onClose: () => void;
  review: TimesheetReviewView | null;
  hrFinalReview: boolean;
}) {
  if (!review) return null;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={`Review timesheet · ${review.employeeName}`}
      description={`${review.weekLabel}${review.submittedAt ? ` · Submitted ${formatTimestamp(review.submittedAt)}` : ""}`}
    >
      <ReviewForm review={review} onDone={onClose} hrFinalReview={hrFinalReview} />
    </Dialog>
  );
}

function ReviewForm({ review, onDone, hrFinalReview }: { review: TimesheetReviewView; onDone: () => void; hrFinalReview: boolean }) {
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [decision, setDecision] = useState<"approved" | "changes_requested" | null>(null);
  const toast = useToast();

  const decide = (choice: "approved" | "changes_requested") => {
    if (choice === "changes_requested" && note.trim().length < 5) {
      setNoteError("Explain what needs to change so the employee can fix it.");
      return;
    }
    setDecision(choice);
    startTransition(async () => {
      setFormError(null);
      const result = await reviewTimesheetAction({ timesheetId: review.timesheetId, decision: choice, note });
      if (result.ok) {
        toast.show(result.message);
        onDone();
      } else if (result.fieldErrors?.note) {
        setNoteError(result.fieldErrors.note);
      } else {
        setFormError(result.error);
      }
    });
  };

  const leaveWork = review.perDay.filter((d) => d.onApprovedLeave && d.minutes > 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Avatar name={review.employeeName} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">{review.employeeName}</p>
          <p className="text-sm text-ink-soft">{review.employeeTitle}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="font-heading text-xl font-semibold text-ink">{formatHours(review.totalMinutes)}</p>
          <p className="text-xs text-ink-soft">on your projects</p>
        </div>
      </div>

      {/* Daily strip for the visible projects */}
      <ol className="grid grid-cols-7 gap-1.5" aria-label="Hours per day on your projects">
        {review.perDay.map((d) => (
          <li
            key={d.date}
            className={cn(
              "rounded-btn border px-1 py-2 text-center",
              d.onApprovedLeave ? "border-info/30 bg-info-tint" : "border-hairline",
            )}
          >
            <span className="block text-xs text-ink-soft">{formatWeekday(d.date)}</span>
            <span className="block text-sm font-medium text-ink tabular-nums">{d.minutes > 0 ? formatHoursNumber(d.minutes) : "–"}</span>
            {d.onApprovedLeave && (
              <span className="mt-0.5 flex items-center justify-center gap-0.5 text-[11px] text-info">
                <TreePalm className="size-3" aria-hidden /> Leave
              </span>
            )}
          </li>
        ))}
      </ol>

      {leaveWork.length > 0 && (
        <Callout tone="info" icon={<TreePalm className="size-4" />} title="Work recorded on an approved leave day">
          {leaveWork.map((d) => `${formatShortDate(d.date)} (${formatHours(d.minutes)})`).join(", ")}. Both the leave and the work are kept
          as recorded - this is shown for context, not as a problem.
        </Callout>
      )}

      {review.projects.map((project) => (
        <section key={project.id} aria-label={project.name} className="rounded-btn border border-hairline">
          <header className="flex items-center justify-between gap-3 border-b border-hairline bg-surface-subtle px-3 py-2">
            <ProjectLabel project={project} showCode className="text-sm font-medium text-ink" />
            <span className="text-sm font-medium text-ink tabular-nums">{formatHours(project.minutes)}</span>
          </header>
          <ul className="divide-y divide-hairline">
            {project.entries.map((e) => (
              <li key={e.id} className="flex items-start gap-3 px-3 py-2.5 text-sm">
                <span className="w-20 shrink-0 text-ink-soft">{formatShortDate(e.date)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-ink">{e.taskLabel}</span>
                  {e.note && <span className="mt-0.5 block text-text-body">{e.note}</span>}
                </span>
                {e.source ? <SourceBadge source={e.source} /> : <span className="text-xs text-ink-soft">Manual</span>}
                <span className="w-12 shrink-0 text-right font-medium text-ink tabular-nums">{formatHours(e.minutes)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {review.hasOtherProjects && (
        <p className="flex items-start gap-2 text-sm text-ink-soft">
          <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
          {review.employeeName.split(" ")[0]} also recorded time on projects you don&apos;t manage. Those entries are reviewed by their own
          project managers and are not shown here.
        </p>
      )}
      {review.employeeNote && (
        <Callout tone="neutral" icon={<MessageSquare className="size-4" />} title="Note from the employee">
          &ldquo;{review.employeeNote}&rdquo;
        </Callout>
      )}

      <Field label="Review note" optional={true} error={noteError ?? undefined} hint="Required when requesting changes. Visible to the employee.">
        {(p) => (
          <Textarea
            {...p}
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setNoteError(null);
            }}
            placeholder="e.g. Please split Thursday's ATL-498 entry by task"
          />
        )}
      </Field>

      {formError && (
        <Callout tone="danger" icon={<Info className="size-4" />}>
          {formError}
        </Callout>
      )}

      <div className="flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-text-body">
          {hrFinalReview
            ? "After all project managers approve, HR completes a final review (pending client confirmation)."
            : "The timesheet is approved once every project manager has approved their part."}
        </p>
        <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => decide("changes_requested")} pending={pending && decision === "changes_requested"} disabled={pending}>
            Request changes
          </Button>
          <Button variant="dark" onClick={() => decide("approved")} pending={pending && decision === "approved"} disabled={pending} icon={<Check className="size-4" aria-hidden />}>
            Approve {review.projects.length > 1 ? `${review.projects.length} projects` : project0(review)}
          </Button>
        </div>
      </div>
    </div>
  );
}

function project0(review: TimesheetReviewView): string {
  return review.projects[0]?.code ?? "";
}
