"use client";

import { useState, useTransition } from "react";
import { Info, UsersRound } from "lucide-react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { daysBetweenInclusive, isValidISODate, isWeekend } from "@/lib/domain/dates";
import { formatDays, pluralise } from "@/lib/domain/format";
import { LEAVE_PORTION_LABEL, LEAVE_TYPE_LABEL } from "@/lib/domain/leave";
import type { LeavePortion, LeaveType } from "@/lib/domain/types";
import { requestLeaveAction } from "@/lib/server/actions";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/LegacyButton";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Callout } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";

export function LeaveRequestDialog({ open, onClose, data }: { open: boolean; onClose: () => void; data: EmployeeWorkspace }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Request leave"
      description={data.leave.approverName ? `Sent to ${data.leave.approverName} for approval.` : "Sent to your manager for approval."}
    >
      <LeaveForm data={data} onDone={onClose} />
    </Dialog>
  );
}

function LeaveForm({ data, onDone }: { data: EmployeeWorkspace; onDone: () => void }) {
  const [type, setType] = useState<LeaveType>("annual");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [portion, setPortion] = useState<LeavePortion>("full");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const end = endDate || startDate;
  const validRange = isValidISODate(startDate) && isValidISODate(end) && end >= startDate;
  const singleDay = validRange && startDate === end;
  const effectivePortion = singleDay ? portion : "full";
  // Preview only - the server recalculates with the employee's work pattern.
  const workingDays = validRange ? daysBetweenInclusive(startDate, end).filter((d) => !isWeekend(d)).length : 0;
  const requestedDays = effectivePortion === "full" ? workingDays : workingDays > 0 ? 0.5 : 0;
  const balance = data.leave.balances.find((b) => b.type === type)!;
  const clashes = validRange
    ? Math.max(0, ...daysBetweenInclusive(startDate, end).map((d) => data.leave.teamAwayDates[d] ?? 0))
    : 0;

  const submit = () =>
    startTransition(async () => {
      setFormError(null);
      const result = await requestLeaveAction({ type, startDate, endDate: end, portion: effectivePortion, reason });
      if (result.ok) {
        toast.show(result.message);
        onDone();
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.fieldErrors ? null : result.error);
      }
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-4"
    >
      <Field label="Leave type" error={errors.type}>
        {(p) => (
          <Select {...p} value={type} onChange={(e) => setType(e.target.value as LeaveType)}>
            {data.leave.balances.map((b) => (
              <option key={b.type} value={b.type}>
                {LEAVE_TYPE_LABEL[b.type]} - {formatDays(b.available)} available
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="First day" error={errors.startDate}>
          {(p) => (
            <Input
              {...p}
              type="date"
              min={type === "sick" ? undefined : data.today}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (endDate && e.target.value > endDate) setEndDate(e.target.value);
              }}
            />
          )}
        </Field>
        <Field label="Last day" error={errors.endDate}>
          {(p) => <Input {...p} type="date" min={startDate || data.today} value={endDate} onChange={(e) => setEndDate(e.target.value)} />}
        </Field>
      </div>
      <Field label="Duration" error={errors.portion} hint={singleDay ? undefined : "Half days are available for single-day requests."}>
        {(p) => (
          <Select {...p} value={effectivePortion} disabled={!singleDay} onChange={(e) => setPortion(e.target.value as LeavePortion)}>
            {(Object.keys(LEAVE_PORTION_LABEL) as LeavePortion[]).map((key) => (
              <option key={key} value={key}>
                {LEAVE_PORTION_LABEL[key]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Note for your manager" optional error={errors.reason}>
        {(p) => <Textarea {...p} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />}
      </Field>

      {validRange && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <Callout tone="neutral" icon={<Info className="size-4" />}>
            {requestedDays > 0 ? (
              <>
                {formatDays(requestedDays)} of {LEAVE_TYPE_LABEL[type].toLowerCase()}. About {formatDays(Math.max(0, balance.available - requestedDays))}{" "}
                would remain.
              </>
            ) : (
              "These dates fall on a weekend - choose working days."
            )}
          </Callout>
          {clashes > 0 && (
            <Callout tone="warning" icon={<UsersRound className="size-4" />}>
              {pluralise(clashes, "teammate is", "teammates are")} already away or requesting leave on some of these dates. You can still
              request - your manager will see the overlap.
            </Callout>
          )}
        </div>
      )}
      {formError && (
        <Callout tone="danger" icon={<Info className="size-4" />}>
          {formError}
        </Callout>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-hairline pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button variant="dark" type="submit" pending={pending} disabled={!validRange}>
          Send request
        </Button>
      </div>
    </form>
  );
}
