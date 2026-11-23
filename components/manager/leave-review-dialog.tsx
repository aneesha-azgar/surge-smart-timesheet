"use client";

import { useState, useTransition } from "react";
import { Check, Info, UsersRound } from "lucide-react";
import type { LeaveReviewView } from "@/lib/queries/views";
import { formatTimestamp } from "@/lib/domain/dates";
import { formatDays } from "@/lib/domain/format";
import { LEAVE_PORTION_LABEL } from "@/lib/domain/leave";
import { decideLeaveAction } from "@/lib/server/actions";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/LegacyButton";
import { Field, Textarea } from "@/components/ui/field";
import { Callout } from "@/components/ui/feedback";
import { Avatar } from "@/components/ui/identity";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";

export function LeaveReviewDialog({ open, onClose, review }: { open: boolean; onClose: () => void; review: LeaveReviewView | null }) {
  if (!review) return null;
  return (
    <Dialog open={open} onClose={onClose} title={`Leave request · ${review.employeeName}`} description={`Requested ${formatTimestamp(review.requestedAt)}`}>
      <LeaveDecisionForm review={review} onDone={onClose} />
    </Dialog>
  );
}

function LeaveDecisionForm({ review, onDone }: { review: LeaveReviewView; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [decision, setDecision] = useState<"approved" | "rejected" | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const decide = (choice: "approved" | "rejected") => {
    if (choice === "rejected" && note.trim().length < 5) {
      setNoteError("Give a short reason so your colleague can plan around it.");
      return;
    }
    setDecision(choice);
    startTransition(async () => {
      setFormError(null);
      const result = await decideLeaveAction({ leaveId: review.leaveId, decision: choice, note });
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

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Avatar name={review.employeeName} />
        <div>
          <p className="text-sm font-medium text-ink">{review.employeeName}</p>
          <p className="text-sm text-ink-soft">{review.employeeTitle}</p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-btn border border-hairline p-4 text-sm">
        <div>
          <dt className="text-ink-soft">Type</dt>
          <dd className="font-medium text-ink">{review.typeLabel}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">Dates</dt>
          <dd className="font-medium text-ink">
            {review.dateLabel}
            {review.portion !== "full" && ` · ${LEAVE_PORTION_LABEL[review.portion]}`}
          </dd>
        </div>
        <div>
          <dt className="text-ink-soft">Working days</dt>
          <dd className="font-medium text-ink">{formatDays(review.days)}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">Balance after approval</dt>
          <dd className="font-medium text-ink">
            {formatDays(review.balanceAfter)} <span className="font-normal text-ink-soft">of {formatDays(review.available)}</span>
          </dd>
        </div>
        {review.reason && (
          <div className="col-span-2">
            <dt className="text-ink-soft">Note from {review.employeeName.split(" ")[0]}</dt>
            <dd className="text-ink">&ldquo;{review.reason}&rdquo;</dd>
          </div>
        )}
      </dl>

      <div>
        <h3 className="flex items-center gap-2 font-sans text-sm font-medium text-ink">
          <UsersRound className="size-4" aria-hidden />
          Team availability on these dates
        </h3>
        {review.overlapping.length === 0 ? (
          <p className="mt-1.5 text-sm text-text-body">Nobody else in your team is away or requesting leave on these dates.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {review.overlapping.map((o) => (
              <li key={`${o.name}-${o.dateLabel}`} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-ink">
                  {o.name} <span className="text-ink-soft">· {o.dateLabel}</span>
                </span>
                <StatusBadge size="sm" tone={o.status === "approved" ? "neutral" : "warning"} label={o.status === "approved" ? "Away" : "Requested"} />
              </li>
            ))}
          </ul>
        )}
        {review.allocatedHoursPerWeek > 0 && (
          <p className="mt-2 text-sm text-ink-soft">
            Allocated {review.allocatedHoursPerWeek}h per week to your projects.
          </p>
        )}
      </div>

      <Field label="Note to employee" optional hint="Required if you decline." error={noteError ?? undefined}>
        {(p) => (
          <Textarea
            {...p}
            rows={2}
            maxLength={300}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setNoteError(null);
            }}
          />
        )}
      </Field>

      {formError && (
        <Callout tone="danger" icon={<Info className="size-4" />}>
          {formError}
        </Callout>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-hairline pt-4 sm:flex-row sm:justify-end">
        <Button variant="danger" onClick={() => decide("rejected")} pending={pending && decision === "rejected"} disabled={pending}>
          Decline
        </Button>
        <Button variant="dark" onClick={() => decide("approved")} pending={pending && decision === "approved"} disabled={pending} icon={<Check className="size-4" aria-hidden />}>
          Approve leave
        </Button>
      </div>
    </div>
  );
}
