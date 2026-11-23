import type { Database, Role, SessionUser } from "../domain/types";

/**
 * Role- and project-scoped authorisation rules.
 *
 * These pure functions are the single source of truth for "who may see or do
 * what". They are called by the data-access layer and by every Server Action;
 * hiding navigation in the UI is a convenience, not the protection.
 */

export type Permission =
  | "timesheet:own"
  | "leave:own"
  | "timesheet:review"
  | "leave:review"
  | "team:view"
  | "reports:view";

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  employee: ["timesheet:own", "leave:own"],
  project_manager: ["timesheet:own", "leave:own", "timesheet:review", "leave:review", "team:view", "reports:view"],
};

export function hasPermission(user: Pick<SessionUser, "role">, permission: Permission): boolean {
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

/** Projects whose data this manager may see: only those they manage. */
export function managedProjectIds(db: Database, user: Pick<SessionUser, "employeeId" | "role">): string[] {
  if (user.role !== "project_manager") return [];
  return db.projects.filter((p) => p.managerId === user.employeeId).map((p) => p.id);
}

/** People allocated to any project the manager manages, plus direct reports. */
export function teamMemberIds(db: Database, user: Pick<SessionUser, "employeeId" | "role">): string[] {
  if (user.role !== "project_manager") return [];
  const projects = new Set(managedProjectIds(db, user));
  const ids = new Set<string>();
  for (const a of db.allocations) if (projects.has(a.projectId)) ids.add(a.employeeId);
  for (const e of db.employees) if (e.managerId === user.employeeId) ids.add(e.id);
  ids.delete(user.employeeId);
  return [...ids];
}

/**
 * Who reviews one project's part of a timesheet: the project's manager - or,
 * when the manager is reviewing their own time, their reporting manager
 * (nobody approves their own hours).
 */
export function projectReviewerId(db: Database, timesheetOwnerId: string, projectId: string): string | null {
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) return null;
  if (project.managerId !== timesheetOwnerId) return project.managerId;
  return db.employees.find((e) => e.id === timesheetOwnerId)?.managerId ?? null;
}

export function canReviewProjectPortion(
  db: Database,
  user: SessionUser,
  timesheetOwnerId: string,
  projectId: string,
): boolean {
  return (
    hasPermission(user, "timesheet:review") &&
    timesheetOwnerId !== user.employeeId &&
    projectReviewerId(db, timesheetOwnerId, projectId) === user.employeeId
  );
}

/**
 * Leave is decided by the employee's reporting manager. (Assumption: the
 * backlog says project managers decide leave; the client has not confirmed
 * whether HR must also confirm it.)
 */
export function canDecideLeave(db: Database, user: SessionUser, employeeId: string): boolean {
  if (!hasPermission(user, "leave:review") || employeeId === user.employeeId) return false;
  return db.employees.find((e) => e.id === employeeId)?.managerId === user.employeeId;
}

/** Teammates an employee shares a project with (for the availability view). */
export function projectColleagueIds(db: Database, employeeId: string): string[] {
  const myProjects = new Set(
    db.allocations.filter((a) => a.employeeId === employeeId).map((a) => a.projectId),
  );
  const ids = new Set<string>();
  for (const a of db.allocations) {
    const project = db.projects.find((p) => p.id === a.projectId);
    if (myProjects.has(a.projectId) && !project?.isInternal) ids.add(a.employeeId);
  }
  ids.delete(employeeId);
  return [...ids];
}
