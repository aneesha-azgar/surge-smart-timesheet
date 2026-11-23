import { addDays, isValidISODate, isWeekend, weekDates, weekdayIndex } from "./dates";
import type {
  ActivitySuggestion,
  Employee,
  ISODate,
  LeaveRecord,
  LeaveStatus,
  TimeEntry,
} from "./types";

export const MAX_DAY_MINUTES = 24 * 60;
export const MIN_ENTRY_MINUTES = 15;
export const ENTRY_STEP_MINUTES = 15;

/* ------------------------------------------------------------------ */
/* Leave on a given day                                                */
/* ------------------------------------------------------------------ */

export function leaveOnDate(
  leave: readonly LeaveRecord[],
  employeeId: string,
  date: ISODate,
  statuses: readonly LeaveStatus[] = ["approved"],
): LeaveRecord | undefined {
  return leave.find(
    (l) =>
      l.employeeId === employeeId &&
      statuses.includes(l.status) &&
      l.startDate <= date &&
      date <= l.endDate,
  );
}

/** Fraction of a scheduled day covered by a leave record (1 or 0.5). */
export function leaveFraction(record: LeaveRecord | undefined): number {
  if (!record) return 0;
  return record.portion === "full" ? 1 : 0.5;
}

export function scheduledMinutes(employee: Employee, date: ISODate): number {
  return employee.workPattern[weekdayIndex(date)] ?? 0;
}

/**
 * Expected working minutes for a day: the employee's work pattern minus
 * approved leave. Pending leave does not reduce expectations until approved.
 */
export function expectedMinutesForDay(
  employee: Employee,
  date: ISODate,
  leave: readonly LeaveRecord[],
): number {
  const scheduled = scheduledMinutes(employee, date);
  const approved = leaveOnDate(leave, employee.id, date, ["approved"]);
  return Math.round(scheduled * (1 - leaveFraction(approved)));
}

/* ------------------------------------------------------------------ */
/* Week summary                                                        */
/* ------------------------------------------------------------------ */

export interface DaySummary {
  date: ISODate;
  isWeekend: boolean;
  scheduledMinutes: number;
  expectedMinutes: number;
  recordedMinutes: number;
  approvedLeave: Pick<LeaveRecord, "id" | "type" | "portion"> | null;
  pendingLeave: Pick<LeaveRecord, "id" | "type" | "portion"> | null;
  /** Work recorded on a day with approved leave - both are kept (client rule). */
  workedOnLeave: boolean;
  /** Work recorded on a weekend or non-scheduled day - kept visible. */
  workedOutsideSchedule: boolean;
}

export interface WeekSummary {
  weekStart: ISODate;
  days: DaySummary[];
  recordedMinutes: number;
  expectedMinutes: number;
  scheduledMinutes: number;
  approvedLeaveMinutes: number;
}

export function summariseWeek(
  employee: Employee,
  weekStart: ISODate,
  entries: readonly TimeEntry[],
  leave: readonly LeaveRecord[],
): WeekSummary {
  const days = weekDates(weekStart).map<DaySummary>((date) => {
    const recorded = entries
      .filter((e) => e.employeeId === employee.id && e.date === date)
      .reduce((sum, e) => sum + e.minutes, 0);
    const scheduled = scheduledMinutes(employee, date);
    const approved = leaveOnDate(leave, employee.id, date, ["approved"]);
    const pending = leaveOnDate(leave, employee.id, date, ["pending"]);
    return {
      date,
      isWeekend: isWeekend(date),
      scheduledMinutes: scheduled,
      expectedMinutes: expectedMinutesForDay(employee, date, leave),
      recordedMinutes: recorded,
      approvedLeave: approved ? { id: approved.id, type: approved.type, portion: approved.portion } : null,
      pendingLeave: pending ? { id: pending.id, type: pending.type, portion: pending.portion } : null,
      workedOnLeave: Boolean(approved) && recorded > 0,
      workedOutsideSchedule: scheduled === 0 && recorded > 0,
    };
  });

  const recordedMinutes = days.reduce((s, d) => s + d.recordedMinutes, 0);
  const expectedMinutes = days.reduce((s, d) => s + d.expectedMinutes, 0);
  const scheduled = days.reduce((s, d) => s + d.scheduledMinutes, 0);
  return {
    weekStart,
    days,
    recordedMinutes,
    expectedMinutes,
    scheduledMinutes: scheduled,
    approvedLeaveMinutes: scheduled - expectedMinutes,
  };
}

/* ------------------------------------------------------------------ */
/* Grouping for the weekly grid                                        */
/* ------------------------------------------------------------------ */

export interface ProjectWeekRow {
  projectId: string;
  /** Minutes per day, Monday..Sunday. */
  perDay: number[];
  total: number;
  entryIds: string[][];
}

export function groupEntriesByProject(
  weekStart: ISODate,
  entries: readonly TimeEntry[],
  projectOrder: readonly string[] = [],
): ProjectWeekRow[] {
  const dates = weekDates(weekStart);
  const rows = new Map<string, ProjectWeekRow>();
  for (const entry of entries) {
    const dayIndex = dates.indexOf(entry.date);
    if (dayIndex === -1) continue;
    let row = rows.get(entry.projectId);
    if (!row) {
      row = {
        projectId: entry.projectId,
        perDay: Array(7).fill(0),
        total: 0,
        entryIds: Array.from({ length: 7 }, () => []),
      };
      rows.set(entry.projectId, row);
    }
    row.perDay[dayIndex] += entry.minutes;
    row.total += entry.minutes;
    row.entryIds[dayIndex].push(entry.id);
  }
  const rank = (id: string) => {
    const i = projectOrder.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return [...rows.values()].sort((a, b) => rank(a.projectId) - rank(b.projectId) || b.total - a.total);
}

export function entriesInWeek(entries: readonly TimeEntry[], employeeId: string, weekStart: ISODate): TimeEntry[] {
  const end = addDays(weekStart, 6);
  return entries.filter((e) => e.employeeId === employeeId && e.date >= weekStart && e.date <= end);
}

/* ------------------------------------------------------------------ */
/* Suggestions                                                         */
/* ------------------------------------------------------------------ */

/**
 * Finds an existing entry that already covers this suggestion, so the same
 * work is never counted twice. A match is:
 *  - an entry created from this exact suggestion, or
 *  - an entry on the same day for the same task key (e.g. a Jira issue and
 *    the GitHub commits on its branch describe the same piece of work).
 */
export function findDuplicateEntry(
  suggestion: Pick<ActivitySuggestion, "id" | "employeeId" | "date" | "taskKey">,
  entries: readonly TimeEntry[],
): TimeEntry | undefined {
  return entries.find(
    (e) =>
      e.employeeId === suggestion.employeeId &&
      (e.sourceSuggestionId === suggestion.id ||
        (suggestion.taskKey !== null && e.taskKey === suggestion.taskKey && e.date === suggestion.date)),
  );
}

export interface PendingSuggestionSummary {
  count: number;
  /** Minutes from suggestions whose duration is known (calendar events). */
  knownMinutes: number;
  /** Suggestions where the employee must provide the duration. */
  needsDuration: number;
  bySource: Record<ActivitySuggestion["source"], number>;
}

export function summarisePendingSuggestions(suggestions: readonly ActivitySuggestion[]): PendingSuggestionSummary {
  const pending = suggestions.filter((s) => s.status === "pending");
  return {
    count: pending.length,
    knownMinutes: pending.reduce((sum, s) => sum + (s.suggestedMinutes ?? 0), 0),
    needsDuration: pending.filter((s) => s.suggestedMinutes === null).length,
    bySource: {
      outlook: pending.filter((s) => s.source === "outlook").length,
      jira: pending.filter((s) => s.source === "jira").length,
      github: pending.filter((s) => s.source === "github").length,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

export interface EntryInput {
  date: string;
  projectId: string;
  taskLabel: string;
  minutes: number;
  note: string;
}

export function validateEntryInput(
  input: EntryInput,
  context: {
    weekStart: ISODate;
    allowedProjectIds: readonly string[];
    /** Minutes already recorded on that date, excluding the entry being edited. */
    otherMinutesOnDay: number;
  },
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isValidISODate(input.date)) {
    errors.date = "Choose a valid date.";
  } else if (input.date < context.weekStart || input.date > addDays(context.weekStart, 6)) {
    errors.date = "Choose a date in the current timesheet week.";
  }
  if (!context.allowedProjectIds.includes(input.projectId)) {
    errors.projectId = "Choose one of your assigned projects.";
  }
  const label = input.taskLabel.trim();
  if (label.length < 3) errors.taskLabel = "Describe the work in at least 3 characters.";
  else if (label.length > 120) errors.taskLabel = "Keep the description under 120 characters.";
  if (input.note.length > 500) errors.note = "Keep the note under 500 characters.";

  if (!Number.isFinite(input.minutes) || input.minutes < MIN_ENTRY_MINUTES) {
    errors.minutes = "Enter at least 0.25 hours (15 minutes).";
  } else if (input.minutes % ENTRY_STEP_MINUTES !== 0) {
    errors.minutes = "Use 15-minute steps (0.25 hours).";
  } else if (input.minutes + context.otherMinutesOnDay > MAX_DAY_MINUTES) {
    errors.minutes = "A day cannot exceed 24 recorded hours.";
  }
  return errors;
}
