"use server";

import type { ActionResult } from "../../domain/types";
import { decideLeave, reviewTimesheet, sendTimesheetReminder } from "../../services/review-commands";
import { id, run, text } from "./_shared";

/** Manager review actions: timesheet reviews, leave decisions, reminders (feature 8 extends this). */

export async function reviewTimesheetAction(input: {
  timesheetId: unknown;
  decision: unknown;
  note?: unknown;
}): Promise<ActionResult> {
  if (input.decision !== "approved" && input.decision !== "changes_requested") {
    return { ok: false, error: "Choose a decision." };
  }
  const decision = input.decision;
  return run((ctx) =>
    reviewTimesheet(ctx, { timesheetId: id(input.timesheetId), decision, note: text(input.note, 600) }),
  );
}

export async function decideLeaveAction(input: { leaveId: unknown; decision: unknown; note?: unknown }): Promise<ActionResult> {
  if (input.decision !== "approved" && input.decision !== "rejected") return { ok: false, error: "Choose a decision." };
  const decision = input.decision;
  return run((ctx) => decideLeave(ctx, { leaveId: id(input.leaveId), decision, note: text(input.note, 400) }));
}

export async function sendReminderAction(input: { employeeId: unknown; weekStart: unknown }): Promise<ActionResult> {
  return run((ctx) =>
    sendTimesheetReminder(ctx, { employeeId: id(input.employeeId), weekStart: text(input.weekStart, 10) }),
  );
}
