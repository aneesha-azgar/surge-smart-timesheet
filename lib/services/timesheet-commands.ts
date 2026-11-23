import { formatShortDate, formatWeekRange } from "../domain/dates";
import { formatHours } from "../domain/format";
import { findDuplicateEntry, validateEntryInput, type EntryInput } from "../domain/timesheet";
import type { ActionResult, ActivitySource, Database, SessionUser, TimeEntry } from "../domain/types";
import { createSubmission, isTimesheetEditable, WorkflowError } from "../domain/workflow";
import { hasPermission, projectReviewerId } from "../auth/permissions";
import {
  allocatedProjectIds,
  fail,
  getOrCreateTimesheet,
  nameOf,
  nextId,
  NOT_FOUND,
  notify,
  ok,
  recordAudit,
  weekContains,
} from "./support";

export interface CommandContext {
  db: Database;
  actor: SessionUser;
  /** Timestamp for audit records, e.g. "2026-11-27T14:32". */
  now: string;
  /** Monday of the week that is open for editing. */
  weekStart: string;
}

function ensureEditableWeek(ctx: CommandContext, date: string): string | null {
  if (!weekContains(ctx.weekStart, date)) return "Only the current timesheet week can be changed here.";
  const timesheet = ctx.db.timesheets.find((t) => t.employeeId === ctx.actor.employeeId && t.weekStart === ctx.weekStart);
  if (!isTimesheetEditable(timesheet?.status)) {
    return "This week has been submitted. It can be edited again if a reviewer requests changes.";
  }
  return null;
}

function minutesOnDay(db: Database, employeeId: string, date: string, excludeEntryId?: string): number {
  return db.entries
    .filter((e) => e.employeeId === employeeId && e.date === date && e.id !== excludeEntryId)
    .reduce((s, e) => s + e.minutes, 0);
}

/* ------------------------------------------------------------------ */
/* Suggestions                                                         */
/* ------------------------------------------------------------------ */

export interface AcceptSuggestionInput {
  suggestionId: string;
  /** Present when the employee edited the suggestion before accepting. */
  edits?: Partial<EntryInput>;
  /** Explicitly log separately even though similar work is already logged. */
  logSeparately?: boolean;
}

export function acceptSuggestion(ctx: CommandContext, input: AcceptSuggestionInput): ActionResult<{ entryId: string }> {
  const { db, actor } = ctx;
  if (!hasPermission(actor, "timesheet:own")) return fail(NOT_FOUND);
  const suggestion = db.suggestions.find((s) => s.id === input.suggestionId && s.employeeId === actor.employeeId);
  if (!suggestion) return fail(NOT_FOUND);
  if (suggestion.status !== "pending") return fail("This suggestion has already been reviewed.");

  const weekError = ensureEditableWeek(ctx, input.edits?.date ?? suggestion.date);
  if (weekError) return fail(weekError);

  const duplicate = findDuplicateEntry(suggestion, db.entries);
  if (duplicate && !input.logSeparately) {
    return fail(
      `Already covered by "${duplicate.taskLabel}" (${formatHours(duplicate.minutes)} on ${formatShortDate(duplicate.date)}). Mark it as covered, or edit it to log separately.`,
    );
  }

  const candidate: EntryInput = {
    date: input.edits?.date ?? suggestion.date,
    projectId: input.edits?.projectId ?? suggestion.projectId ?? "",
    taskLabel: input.edits?.taskLabel ?? suggestion.taskLabel,
    minutes: input.edits?.minutes ?? suggestion.suggestedMinutes ?? Number.NaN,
    note: input.edits?.note ?? "",
  };
  if (Number.isNaN(candidate.minutes)) {
    return fail("Enter the time you actually spent - this source cannot know it.", {
      minutes: "Enter the time you actually spent.",
    });
  }
  const errors = validateEntryInput(candidate, {
    weekStart: ctx.weekStart,
    allowedProjectIds: allocatedProjectIds(db, actor.employeeId),
    otherMinutesOnDay: minutesOnDay(db, actor.employeeId, candidate.date),
  });
  if (Object.keys(errors).length > 0) return fail("Check the highlighted fields.", errors);

  const edited =
    candidate.date !== suggestion.date ||
    candidate.projectId !== suggestion.projectId ||
    candidate.taskLabel.trim() !== suggestion.taskLabel ||
    candidate.minutes !== suggestion.suggestedMinutes ||
    candidate.note.trim() !== "";

  const entry: TimeEntry = {
    id: nextId(db, "ent"),
    employeeId: actor.employeeId,
    date: candidate.date,
    projectId: candidate.projectId,
    taskKey: suggestion.taskKey,
    taskLabel: candidate.taskLabel.trim(),
    minutes: candidate.minutes,
    note: candidate.note.trim(),
    origin: "suggestion",
    source: suggestion.source,
    sourceSuggestionId: suggestion.id,
  };
  db.entries.push(entry);
  getOrCreateTimesheet(db, actor.employeeId, ctx.weekStart);
  suggestion.status = edited ? "edited" : "accepted";
  suggestion.resultingEntryId = entry.id;
  suggestion.decidedAt = ctx.now;

  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: edited ? "suggestion.edited_and_accepted" : "suggestion.accepted",
    subjectType: "suggestion",
    subjectId: suggestion.id,
    summary: `${edited ? "Edited and added" : "Added"} "${entry.taskLabel}" (${formatHours(entry.minutes)}) from ${suggestion.source}.`,
  });
  return ok(`${formatHours(entry.minutes)} added to ${formatShortDate(entry.date)}`, { entryId: entry.id });
}

export function rejectSuggestion(ctx: CommandContext, input: { suggestionId: string; reason: string }): ActionResult {
  const { db, actor } = ctx;
  const suggestion = db.suggestions.find((s) => s.id === input.suggestionId && s.employeeId === actor.employeeId);
  if (!suggestion) return fail(NOT_FOUND);
  if (suggestion.status !== "pending") return fail("This suggestion has already been reviewed.");
  const weekError = ensureEditableWeek(ctx, suggestion.date);
  if (weekError) return fail(weekError);

  suggestion.status = "rejected";
  suggestion.rejectionReason = input.reason.trim().slice(0, 200) || "Not work";
  suggestion.decidedAt = ctx.now;
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "suggestion.rejected",
    subjectType: "suggestion",
    subjectId: suggestion.id,
    summary: `Dismissed "${suggestion.title}" (${suggestion.rejectionReason}).`,
  });
  return ok("Suggestion dismissed");
}

export function markSuggestionCovered(ctx: CommandContext, input: { suggestionId: string }): ActionResult {
  const { db, actor } = ctx;
  const suggestion = db.suggestions.find((s) => s.id === input.suggestionId && s.employeeId === actor.employeeId);
  if (!suggestion) return fail(NOT_FOUND);
  if (suggestion.status !== "pending") return fail("This suggestion has already been reviewed.");
  const duplicate = findDuplicateEntry(suggestion, db.entries);
  if (!duplicate) return fail("No matching entry was found - accept or edit the suggestion instead.");

  suggestion.status = "duplicate";
  suggestion.resultingEntryId = duplicate.id;
  suggestion.decidedAt = ctx.now;
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "suggestion.marked_covered",
    subjectType: "suggestion",
    subjectId: suggestion.id,
    summary: `Marked "${suggestion.title}" as covered by "${duplicate.taskLabel}". No hours added.`,
  });
  return ok("Marked as already covered - no hours added");
}

/** Reverts a review decision made this week, removing any entry it created. */
export function undoSuggestion(ctx: CommandContext, input: { suggestionId: string }): ActionResult {
  const { db, actor } = ctx;
  const suggestion = db.suggestions.find((s) => s.id === input.suggestionId && s.employeeId === actor.employeeId);
  if (!suggestion) return fail(NOT_FOUND);
  if (suggestion.status === "pending") return fail("This suggestion is already waiting for review.");
  const weekError = ensureEditableWeek(ctx, suggestion.date);
  if (weekError) return fail(weekError);

  if ((suggestion.status === "accepted" || suggestion.status === "edited") && suggestion.resultingEntryId) {
    db.entries = db.entries.filter((e) => e.id !== suggestion.resultingEntryId);
  }
  suggestion.status = "pending";
  suggestion.resultingEntryId = null;
  suggestion.decidedAt = null;
  suggestion.rejectionReason = null;
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "suggestion.undone",
    subjectType: "suggestion",
    subjectId: suggestion.id,
    summary: `Returned "${suggestion.title}" to review.`,
  });
  return ok("Suggestion returned to review");
}

/* ------------------------------------------------------------------ */
/* Manual entries                                                      */
/* ------------------------------------------------------------------ */

export function addEntry(ctx: CommandContext, input: EntryInput): ActionResult<{ entryId: string }> {
  const { db, actor } = ctx;
  if (!hasPermission(actor, "timesheet:own")) return fail(NOT_FOUND);
  const weekError = ensureEditableWeek(ctx, input.date);
  if (weekError) return fail(weekError, { date: weekError });

  const errors = validateEntryInput(input, {
    weekStart: ctx.weekStart,
    allowedProjectIds: allocatedProjectIds(db, actor.employeeId),
    otherMinutesOnDay: minutesOnDay(db, actor.employeeId, input.date),
  });
  if (Object.keys(errors).length > 0) return fail("Check the highlighted fields.", errors);

  const label = input.taskLabel.trim();
  const entry: TimeEntry = {
    id: nextId(db, "ent"),
    employeeId: actor.employeeId,
    date: input.date,
    projectId: input.projectId,
    taskKey: /^[A-Z][A-Z0-9]+-\d+/.exec(label)?.[0] ?? null,
    taskLabel: label,
    minutes: input.minutes,
    note: input.note.trim(),
    origin: "manual",
    source: null,
    sourceSuggestionId: null,
  };
  db.entries.push(entry);
  getOrCreateTimesheet(db, actor.employeeId, ctx.weekStart);
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "entry.created",
    subjectType: "entry",
    subjectId: entry.id,
    summary: `Added "${label}" (${formatHours(entry.minutes)}) on ${formatShortDate(entry.date)}.`,
  });
  return ok(`${formatHours(entry.minutes)} added to ${formatShortDate(entry.date)}`, { entryId: entry.id });
}

export function updateEntry(ctx: CommandContext, input: EntryInput & { entryId: string }): ActionResult {
  const { db, actor } = ctx;
  const entry = db.entries.find((e) => e.id === input.entryId && e.employeeId === actor.employeeId);
  if (!entry) return fail(NOT_FOUND);
  const weekError = ensureEditableWeek(ctx, entry.date) ?? ensureEditableWeek(ctx, input.date);
  if (weekError) return fail(weekError);

  const errors = validateEntryInput(input, {
    weekStart: ctx.weekStart,
    allowedProjectIds: allocatedProjectIds(db, actor.employeeId),
    otherMinutesOnDay: minutesOnDay(db, actor.employeeId, input.date, entry.id),
  });
  if (Object.keys(errors).length > 0) return fail("Check the highlighted fields.", errors);

  const before = `${entry.taskLabel} ${formatHours(entry.minutes)} ${entry.date}`;
  entry.date = input.date;
  entry.projectId = input.projectId;
  entry.taskLabel = input.taskLabel.trim();
  entry.minutes = input.minutes;
  entry.note = input.note.trim();
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "entry.updated",
    subjectType: "entry",
    subjectId: entry.id,
    summary: `Changed "${before}" to "${entry.taskLabel} ${formatHours(entry.minutes)} ${entry.date}".`,
  });
  return ok("Time entry updated");
}

export function deleteEntry(ctx: CommandContext, input: { entryId: string }): ActionResult {
  const { db, actor } = ctx;
  const entry = db.entries.find((e) => e.id === input.entryId && e.employeeId === actor.employeeId);
  if (!entry) return fail(NOT_FOUND);
  const weekError = ensureEditableWeek(ctx, entry.date);
  if (weekError) return fail(weekError);

  db.entries = db.entries.filter((e) => e.id !== entry.id);
  // An entry created from a suggestion returns that suggestion to review,
  // so the activity is not silently lost.
  for (const s of db.suggestions) {
    if (s.resultingEntryId === entry.id) {
      s.status = "pending";
      s.resultingEntryId = null;
      s.decidedAt = null;
    }
  }
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "entry.deleted",
    subjectType: "entry",
    subjectId: entry.id,
    summary: `Removed "${entry.taskLabel}" (${formatHours(entry.minutes)}) on ${formatShortDate(entry.date)}.`,
  });
  return ok("Time entry removed");
}

/* ------------------------------------------------------------------ */
/* Submission                                                          */
/* ------------------------------------------------------------------ */

export function submitTimesheet(
  ctx: CommandContext,
  input: { weekStart: string; confirmed: boolean; note: string },
): ActionResult {
  const { db, actor } = ctx;
  if (!hasPermission(actor, "timesheet:own")) return fail(NOT_FOUND);
  if (input.weekStart !== ctx.weekStart) return fail("Only the current week can be submitted here.");
  if (!input.confirmed) {
    return fail("Confirm that the hours reflect your actual work.", {
      confirmed: "Please confirm before submitting.",
    });
  }
  if (input.note.length > 500) return fail("Keep the note under 500 characters.", { note: "Too long." });

  const entries = db.entries.filter((e) => e.employeeId === actor.employeeId && weekContains(ctx.weekStart, e.date));
  const timesheet = getOrCreateTimesheet(db, actor.employeeId, ctx.weekStart);
  let submitted;
  try {
    submitted = createSubmission(timesheet, entries.map((e) => e.projectId), ctx.now, input.note.trim());
  } catch (error) {
    if (error instanceof WorkflowError) return fail(error.message);
    throw error;
  }
  Object.assign(timesheet, submitted);

  const reviewers = new Set(
    timesheet.projectReviews
      .map((r) => projectReviewerId(db, actor.employeeId, r.projectId))
      .filter((id): id is string => Boolean(id)),
  );
  const weekLabel = formatWeekRange(ctx.weekStart);
  for (const reviewerId of reviewers) {
    notify(db, reviewerId, ctx.now, "Timesheet submitted", `${nameOf(db, actor.employeeId)} submitted ${weekLabel}.`, "/approvals");
  }
  const total = entries.reduce((s, e) => s + e.minutes, 0);
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "timesheet.submitted",
    subjectType: "timesheet",
    subjectId: timesheet.id,
    summary: `Submitted ${weekLabel} (${formatHours(total)} across ${timesheet.projectReviews.length} projects).`,
  });
  return ok(`Timesheet submitted for review (${formatHours(total)})`);
}

/* ------------------------------------------------------------------ */
/* Preferences                                                         */
/* ------------------------------------------------------------------ */

export function setSourcePreference(
  ctx: CommandContext,
  input: { source: ActivitySource; enabled: boolean },
): ActionResult {
  const { db, actor } = ctx;
  if (!["outlook", "jira", "github"].includes(input.source)) return fail("Unknown source.");
  let prefs = db.preferences.find((p) => p.employeeId === actor.employeeId);
  if (!prefs) {
    prefs = { employeeId: actor.employeeId, enabledSources: { outlook: true, jira: true, github: true } };
    db.preferences.push(prefs);
  }
  prefs.enabledSources[input.source] = input.enabled;
  const label = { outlook: "Outlook calendar", jira: "Jira", github: "GitHub" }[input.source];
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: input.enabled ? "settings.source_enabled" : "settings.source_disabled",
    subjectType: "settings",
    subjectId: input.source,
    summary: `${input.enabled ? "Turned on" : "Turned off"} ${label} suggestions.`,
  });
  return ok(`${label} suggestions ${input.enabled ? "turned on" : "turned off"}`);
}

export function markNotificationsRead(ctx: CommandContext): ActionResult {
  for (const n of ctx.db.notifications) {
    if (n.employeeId === ctx.actor.employeeId) n.read = true;
  }
  return ok("Notifications marked as read");
}
