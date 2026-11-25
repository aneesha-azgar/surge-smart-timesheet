import { formatDateRange, formatWeekRange } from "../domain/dates";
import { LEAVE_TYPE_LABEL } from "../domain/leave";
import type { ActionResult } from "../domain/types";
import { applyProjectReview, canTransitionLeave, WorkflowError } from "../domain/workflow";
import { canDecideLeave, canReviewProjectPortion, hasPermission, teamMemberIds } from "../auth/permissions";
import type { CommandContext } from "./timesheet-commands";
import { fail, nameOf, NOT_FOUND, notify, ok, projectById, recordAudit } from "./support";

export type ReviewDecision = "approved" | "changes_requested";

/**
 * Applies a manager's decision to every project portion of a timesheet that
 * this manager is responsible for. Portions belonging to other managers are
 * untouched and never revealed.
 */
export function reviewTimesheet(
  ctx: CommandContext,
  input: { timesheetId: string; decision: ReviewDecision; note: string },
): ActionResult {
  const { db, actor } = ctx;
  if (!hasPermission(actor, "timesheet:review")) return fail(NOT_FOUND);
  if (input.decision !== "approved" && input.decision !== "changes_requested") return fail("Choose a decision.");
  const note = input.note.trim().slice(0, 500);
  if (input.decision === "changes_requested" && note.length < 5) {
    return fail("Explain what needs to change.", { note: "Add a short explanation (at least 5 characters)." });
  }

  const timesheet = db.timesheets.find((t) => t.id === input.timesheetId);
  if (!timesheet) return fail(NOT_FOUND);
  const mine = timesheet.projectReviews.filter((r) =>
    canReviewProjectPortion(db, actor, timesheet.employeeId, r.projectId),
  );
  if (mine.length === 0) return fail(NOT_FOUND);
  const pending = mine.filter((r) => r.status === "pending");
  if (pending.length === 0) return fail("You have already reviewed this timesheet.");

  let updated = timesheet;
  try {
    for (const review of pending) {
      updated = applyProjectReview(updated, {
        projectId: review.projectId,
        decision: input.decision,
        reviewerId: actor.employeeId,
        note,
        decidedAt: ctx.now,
      });
    }
  } catch (error) {
    if (error instanceof WorkflowError) return fail(error.message);
    throw error;
  }
  Object.assign(timesheet, updated);

  const projectNames = pending.map((r) => projectById(db, r.projectId)?.name ?? r.projectId).join(" and ");
  const week = formatWeekRange(timesheet.weekStart);
  const employeeName = nameOf(db, timesheet.employeeId);
  if (input.decision === "approved") {
    notify(db, timesheet.employeeId, ctx.now, "Timesheet approved", `${projectNames} hours for ${week} were approved.`, "/timesheets");
  } else {
    notify(
      db,
      timesheet.employeeId,
      ctx.now,
      "Changes requested",
      `${nameOf(db, actor.employeeId)} asked for changes to ${projectNames} hours for ${week}: "${note}"`,
      "/dashboard#weekly-timesheet",
    );
  }
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: input.decision === "approved" ? "timesheet.approved" : "timesheet.changes_requested",
    subjectType: "timesheet",
    subjectId: timesheet.id,
    summary:
      input.decision === "approved"
        ? `Approved ${projectNames} hours for ${employeeName} (${week}).`
        : `Requested changes to ${projectNames} hours for ${employeeName} (${week}).`,
  });
  return ok(
    input.decision === "approved"
      ? `Approved ${employeeName}'s ${projectNames} hours`
      : `Changes requested from ${employeeName}`,
  );
}

export function decideLeave(
  ctx: CommandContext,
  input: { leaveId: string; decision: "approved" | "rejected"; note: string },
): ActionResult {
  const { db, actor } = ctx;
  const record = db.leave.find((l) => l.id === input.leaveId);
  if (!record || !canDecideLeave(db, actor, record.employeeId)) return fail(NOT_FOUND);
  if (input.decision !== "approved" && input.decision !== "rejected") return fail("Choose a decision.");
  if (!canTransitionLeave(record.status, input.decision)) return fail("This request has already been decided.");
  const note = input.note.trim().slice(0, 300);
  if (input.decision === "rejected" && note.length < 5) {
    return fail("Give a reason for declining.", { note: "A reason helps your colleague plan (at least 5 characters)." });
  }

  record.status = input.decision;
  record.decidedBy = actor.employeeId;
  record.decidedAt = ctx.now;
  record.decisionNote = note;

  const range = formatDateRange(record.startDate, record.endDate);
  const type = LEAVE_TYPE_LABEL[record.type];
  const employeeName = nameOf(db, record.employeeId);
  notify(
    db,
    record.employeeId,
    ctx.now,
    input.decision === "approved" ? "Leave approved" : "Leave declined",
    input.decision === "approved"
      ? `${type} for ${range} was approved by ${nameOf(db, actor.employeeId)}.`
      : `${type} for ${range} was declined: "${note}"`,
    "/leave",
  );
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: input.decision === "approved" ? "leave.approved" : "leave.declined",
    subjectType: "leave",
    subjectId: record.id,
    summary: `${input.decision === "approved" ? "Approved" : "Declined"} ${type.toLowerCase()} for ${employeeName} (${range}).`,
  });
  return ok(input.decision === "approved" ? `Leave approved for ${employeeName}` : `Leave declined for ${employeeName}`);
}

/** Adds an in-app reminder for a team member whose timesheet is not submitted. */
export function sendTimesheetReminder(
  ctx: CommandContext,
  input: { employeeId: string; weekStart: string },
): ActionResult {
  const { db, actor } = ctx;
  if (!hasPermission(actor, "team:view") || !teamMemberIds(db, actor).includes(input.employeeId)) {
    return fail(NOT_FOUND);
  }
  const timesheet = db.timesheets.find((t) => t.employeeId === input.employeeId && t.weekStart === input.weekStart);
  if (timesheet && timesheet.status !== "draft") return fail("That timesheet has already been submitted.");
  const today = ctx.now.slice(0, 10);
  const already = db.audit.some(
    (a) =>
      a.action === "reminder.sent" &&
      a.subjectId === `${input.employeeId}:${input.weekStart}` &&
      a.at.startsWith(today),
  );
  if (already) return fail("A reminder was already sent today.");

  const week = formatWeekRange(input.weekStart);
  notify(
    db,
    input.employeeId,
    ctx.now,
    "Timesheet reminder",
    `${nameOf(db, actor.employeeId)} reminded you to submit ${week}.`,
    "/timesheets",
  );
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "reminder.sent",
    subjectType: "reminder",
    subjectId: `${input.employeeId}:${input.weekStart}`,
    summary: `Sent an in-app reminder to ${nameOf(db, input.employeeId)} for ${week}.`,
  });
  return ok(`Reminder added to ${nameOf(db, input.employeeId)}'s notifications`);
}
