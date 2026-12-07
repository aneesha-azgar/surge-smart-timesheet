import { addDays } from "../domain/dates";
import type {
  ActionResult,
  AuditEvent,
  Database,
  Employee,
  ISODate,
  Project,
  WeeklyTimesheet,
} from "../domain/types";

export function nextId(db: Database, prefix: string): string {
  db.sequence += 1;
  return `${prefix}-${db.sequence}`;
}

export function ok<T = undefined>(message: string, data?: T): ActionResult<T> {
  return data === undefined ? { ok: true, message } : { ok: true, message, data };
}

export function fail(error: string, fieldErrors?: Record<string, string>): { ok: false; error: string; fieldErrors?: Record<string, string> } {
  return fieldErrors && Object.keys(fieldErrors).length > 0 ? { ok: false, error, fieldErrors } : { ok: false, error };
}

/** Generic "not found" - never reveals whether another user's record exists. */
export const NOT_FOUND = "That item could not be found or is not available to you.";

export function recordAudit(
  db: Database,
  event: Omit<AuditEvent, "id">,
): void {
  db.audit.unshift({ id: nextId(db, "aud"), ...event });
}

export function notify(
  db: Database,
  employeeId: string,
  at: string,
  title: string,
  body: string,
  href: string,
): void {
  db.notifications.unshift({ id: nextId(db, "ntf"), employeeId, createdAt: at, title, body, href, read: false });
}

export function employeeById(db: Database, id: string): Employee | undefined {
  return db.employees.find((e) => e.id === id);
}

export function projectById(db: Database, id: string): Project | undefined {
  return db.projects.find((p) => p.id === id);
}

export function nameOf(db: Database, employeeId: string): string {
  return employeeById(db, employeeId)?.name ?? "Unknown";
}

export function allocatedProjectIds(db: Database, employeeId: string): string[] {
  return db.assignments.filter((a) => a.employeeId === employeeId).map((a) => a.projectId);
}

export function getOrCreateTimesheet(db: Database, employeeId: string, weekStart: ISODate): WeeklyTimesheet {
  let timesheet = db.timesheets.find((t) => t.employeeId === employeeId && t.weekStart === weekStart);
  if (!timesheet) {
    timesheet = {
      id: `ts-${employeeId.replace(/^emp-/, "")}-${weekStart}`,
      employeeId,
      weekStart,
      status: "draft",
      submittedAt: null,
      employeeNote: "",
      projectReviews: [],
    };
    db.timesheets.push(timesheet);
  }
  return timesheet;
}

export function weekContains(weekStart: ISODate, date: ISODate): boolean {
  return date >= weekStart && date <= addDays(weekStart, 6);
}

/** Reads a trimmed string field from untrusted input. */
export function str(value: unknown, max = 1000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
