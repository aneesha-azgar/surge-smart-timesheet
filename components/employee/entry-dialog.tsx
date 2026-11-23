"use client";

import { useState, useTransition } from "react";
import { Info, Trash } from "lucide-react";
import type { EmployeeWorkspace, EntryView, SuggestionView } from "@/lib/queries/views";
import { formatShortDate, formatTime, weekDates } from "@/lib/domain/dates";
import { formatHours } from "@/lib/domain/format";
import { acceptSuggestionAction, deleteEntryAction, saveEntryAction } from "@/lib/server/actions";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/LegacyButton";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Callout } from "@/components/ui/feedback";
import { SourceBadge } from "@/components/ui/identity";
import { useToast } from "@/components/ui/toast";

export type EntryDialogPayload =
  | { mode: "add"; date?: string; projectId?: string }
  | { mode: "edit"; entry: EntryView }
  | { mode: "suggestion"; suggestion: SuggestionView; logSeparately?: boolean };

function initialValues(payload: EntryDialogPayload, data: EmployeeWorkspace) {
  const fallbackDate = data.today >= data.weekStart && data.today <= weekDates(data.weekStart)[6]! ? data.today : data.weekStart;
  switch (payload.mode) {
    case "add":
      return {
        date: payload.date ?? fallbackDate,
        projectId: payload.projectId ?? data.projects[0]?.id ?? "",
        taskLabel: "",
        hours: "",
        note: "",
      };
    case "edit":
      return {
        date: payload.entry.date,
        projectId: payload.entry.projectId,
        taskLabel: payload.entry.taskLabel,
        hours: String(payload.entry.minutes / 60),
        note: payload.entry.note,
      };
    case "suggestion":
      return {
        date: payload.suggestion.date,
        projectId: payload.suggestion.project?.id ?? data.projects[0]?.id ?? "",
        taskLabel: payload.suggestion.taskLabel,
        hours: payload.suggestion.suggestedMinutes ? String(payload.suggestion.suggestedMinutes / 60) : "",
        note: "",
      };
  }
}

export function EntryDialog({
  open,
  onClose,
  payload,
  data,
  onSuggestionResolved,
}: {
  open: boolean;
  onClose: () => void;
  payload: EntryDialogPayload | null;
  data: EmployeeWorkspace;
  onSuggestionResolved: (id: string) => void;
}) {
  if (!payload) return null;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={payload.mode === "edit" ? "Edit time entry" : payload.mode === "suggestion" ? "Review suggested entry" : "Add time"}
      description={
        payload.mode === "suggestion"
          ? "Adjust anything that is not right. Nothing is added until you confirm."
          : "Record work manually - integrations are optional."
      }
    >
      <EntryForm payload={payload} data={data} onDone={onClose} onSuggestionResolved={onSuggestionResolved} />
    </Dialog>
  );
}

function EntryForm({
  payload,
  data,
  onDone,
  onSuggestionResolved,
}: {
  payload: EntryDialogPayload;
  data: EmployeeWorkspace;
  onDone: () => void;
  onSuggestionResolved: (id: string) => void;
}) {
  const [values, setValues] = useState(() => initialValues(payload, data));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const days = weekDates(data.weekStart);
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = () =>
    startTransition(async () => {
      setFormError(null);
      const edits = { date: values.date, projectId: values.projectId, taskLabel: values.taskLabel, hours: values.hours, note: values.note };
      const result =
        payload.mode === "suggestion"
          ? await acceptSuggestionAction({
              suggestionId: payload.suggestion.id,
              edits,
              logSeparately: payload.logSeparately === true,
            })
          : await saveEntryAction({ ...edits, entryId: payload.mode === "edit" ? payload.entry.id : undefined });
      if (result.ok) {
        if (payload.mode === "suggestion") onSuggestionResolved(payload.suggestion.id);
        toast.show(result.message);
        onDone();
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.fieldErrors ? null : result.error);
      }
    });

  const remove = () =>
    startTransition(async () => {
      if (payload.mode !== "edit") return;
      const result = await deleteEntryAction({ entryId: payload.entry.id });
      if (result.ok) {
        toast.show(result.message);
        onDone();
      } else {
        setFormError(result.error);
      }
    });

  const suggestion = payload.mode === "suggestion" ? payload.suggestion : null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      {suggestion && (
        <div className="rounded-btn border border-hairline bg-surface-subtle p-3">
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge source={suggestion.source} />
            <span className="text-sm font-medium text-ink">{suggestion.title}</span>
          </div>
          <p className="mt-1.5 text-sm text-ink-soft">
            {formatShortDate(suggestion.date)}
            {suggestion.start && ` Â· ${formatTime(suggestion.start)}`}
            {suggestion.end && ` â€“ ${formatTime(suggestion.end)}`}
            {" Â· "}
            {suggestion.suggestedMinutes
              ? `Suggested ${formatHours(suggestion.suggestedMinutes)} from the calendar event`
              : "No duration available - enter the time you actually spent"}
          </p>
        </div>
      )}
      {payload.mode === "suggestion" && payload.logSeparately && suggestion?.coveredBy && (
        <Callout tone="warning" icon={<Info className="size-4" />} title="You are logging this separately">
          &ldquo;{suggestion.coveredBy.taskLabel}&rdquo; ({formatHours(suggestion.coveredBy.minutes)}) is already on{" "}
          {formatShortDate(suggestion.coveredBy.date)}. Only add time that is not already included there.
        </Callout>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Day" error={errors.date}>
          {(p) => (
            <Select {...p} value={values.date} onChange={set("date")}>
              {days.map((d) => (
                <option key={d} value={d}>
                  {formatShortDate(d)}
                  {d === data.today ? " (today)" : ""}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Project" error={errors.projectId}>
          {(p) => (
            <Select {...p} value={values.projectId} onChange={set("projectId")}>
              {data.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({project.code})
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="What did you work on?" error={errors.taskLabel} hint="Start with an issue key (e.g. ATL-521) to link Jira work.">
        {(p) => (
          <Input {...p} value={values.taskLabel} onChange={set("taskLabel")} placeholder="e.g. ATL-521 Biometric login fallback" maxLength={120} />
        )}
      </Field>
      <Field label="Hours" error={errors.minutes} hint="15-minute steps: 0.25 = 15 min, 1.5 = 1 h 30 min.">
        {(p) => (
          <Input
            {...p}
            type="number"
            inputMode="decimal"
            min={0.25}
            max={24}
            step={0.25}
            value={values.hours}
            onChange={set("hours")}
            className="sm:max-w-40"
            autoFocus={payload.mode === "suggestion" && !payload.suggestion.suggestedMinutes}
          />
        )}
      </Field>
      <Field label="Note" optional error={errors.note}>
        {(p) => <Textarea {...p} value={values.note} onChange={set("note")} maxLength={500} rows={2} placeholder="Context for your reviewer" />}
      </Field>

      {formError && (
        <Callout tone="danger" icon={<Info className="size-4" />}>
          {formError}
        </Callout>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {payload.mode === "edit" &&
            (confirmDelete ? (
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-ink-soft">Delete this entry?</span>
                <Button variant="danger" size="sm" onClick={remove} pending={pending}>
                  Delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Keep
                </Button>
              </span>
            ) : (
              <Button variant="ghost" size="sm" icon={<Trash className="size-4" aria-hidden />} onClick={() => setConfirmDelete(true)}>
                Delete entry
              </Button>
            ))}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" onClick={onDone} disabled={pending}>
            Cancel
          </Button>
          <Button variant="dark" type="submit" pending={pending}>
            {payload.mode === "edit" ? "Save changes" : "Add to timesheet"}
          </Button>
        </div>
      </div>
    </form>
  );
}
