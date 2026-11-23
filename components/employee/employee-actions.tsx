"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { useDialogState } from "@/components/ui/dialog";
import { DayDetailDialog, type DayDetailPayload } from "./day-detail-dialog";
import { EntryDialog, type EntryDialogPayload } from "./entry-dialog";
import { LeaveRequestDialog } from "./leave-request-dialog";
import { SubmitDialog } from "./submit-dialog";

interface EmployeeActions {
  data: EmployeeWorkspace;
  openEntry: (payload: EntryDialogPayload) => void;
  openDay: (payload: DayDetailPayload) => void;
  openSubmit: () => void;
  openLeave: () => void;
  /** Suggestions decided in this visit stay in place (collapsed) instead of jumping away. */
  resolvedIds: ReadonlySet<string>;
  markResolved: (id: string) => void;
  unmarkResolved: (id: string) => void;
}

const Context = createContext<EmployeeActions | null>(null);

export function useEmployeeActions(): EmployeeActions {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useEmployeeActions must be used inside <EmployeeActionsProvider>");
  return ctx;
}

export function EmployeeActionsProvider({ data, children }: { data: EmployeeWorkspace; children: ReactNode }) {
  const entry = useDialogState<EntryDialogPayload>();
  const day = useDialogState<DayDetailPayload>();
  const submit = useDialogState<true>();
  const leave = useDialogState<true>();
  const [resolved, setResolved] = useState<ReadonlySet<string>>(new Set());

  const markResolved = useCallback((id: string) => setResolved((s) => new Set(s).add(id)), []);
  const unmarkResolved = useCallback((id: string) => {
    setResolved((s) => {
      const next = new Set(s);
      next.delete(id);
      return next;
    });
  }, []);

  const { show: showEntry } = entry;
  const { show: showDay } = day;
  const { show: showSubmit } = submit;
  const { show: showLeave } = leave;
  const value = useMemo<EmployeeActions>(
    () => ({
      data,
      openEntry: showEntry,
      openDay: showDay,
      openSubmit: () => showSubmit(true),
      openLeave: () => showLeave(true),
      resolvedIds: resolved,
      markResolved,
      unmarkResolved,
    }),
    [data, showEntry, showDay, showSubmit, showLeave, resolved, markResolved, unmarkResolved],
  );

  return (
    <Context value={value}>
      {children}
      <EntryDialog
        key={`entry-${entry.nonce}`}
        open={entry.open}
        onClose={entry.hide}
        payload={entry.payload}
        data={data}
        onSuggestionResolved={markResolved}
      />
      <DayDetailDialog key={`day-${day.nonce}`} open={day.open} onClose={day.hide} payload={day.payload} data={data} onOpenEntry={showEntry} />
      <SubmitDialog key={`submit-${submit.nonce}`} open={submit.open} onClose={submit.hide} data={data} />
      <LeaveRequestDialog key={`leave-${leave.nonce}`} open={leave.open} onClose={leave.hide} data={data} />
    </Context>
  );
}
