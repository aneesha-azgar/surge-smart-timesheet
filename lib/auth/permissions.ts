import { ROLES } from "../domain/enums";
import type { ConnectorAccessRequest, Database, Role, SessionUser } from "../domain/types";

/**
 * Role- and scope-based authorisation rules.
 *
 * These pure functions are the single source of truth for "who may see or do
 * what". They are called by the data-access layer and by every service;
 * hiding navigation in the UI is a convenience, not the protection.
 *
 * Two questions, always both:
 * 1. Capability - does one of the user's roles grant the permission?
 * 2. Scope      - does the data put this record within the user's reach
 *                 (the project they manage, the department they head)?
 *
 * Permission names are `resource:action`.
 */

export type Permission =
  // Every employee
  | "timesheet:own"
  | "leave:own"
  // Project manager
  | "timesheet:review"
  | "leave:review"
  | "project:assign_role"
  | "connector:request"
  // Project manager and department head
  | "team:view"
  | "reports:view"
  // Department head
  | "project:assign_members"
  | "timesheet:approve"
  // HR
  | "employee:create"
  | "employee:update"
  | "employee:list"
  // IT admin
  | "connector:decide"
  | "connector:list";

/** What each role adds. Every account is also an employee. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  employee: ["timesheet:own", "leave:own"],
  project_manager: [
    "timesheet:review",
    "leave:review",
    "project:assign_role",
    "connector:request",
    "team:view",
    "reports:view",
  ],
  department_head: ["project:assign_members", "timesheet:approve", "team:view", "reports:view"],
  hr: ["employee:create", "employee:update", "employee:list"],
  it_admin: ["connector:decide", "connector:list"],
};

type Actor = Pick<SessionUser, "employeeId" | "roles">;

/** Roles as stored, with "employee" guaranteed and duplicates removed. */
export function normaliseRoles(roles: readonly Role[]): Role[] {
  return [...new Set<Role>(["employee", ...roles])];
}

export function hasRole(user: Pick<SessionUser, "roles">, role: Role): boolean {
  return user.roles.includes(role);
}

export function hasPermission(user: Pick<SessionUser, "roles">, permission: Permission): boolean {
  return normaliseRoles(user.roles).some((role) => ROLE_PERMISSIONS[role].includes(permission));
}

/* ------------------------------------------------------------------ */
/* Project manager scope                                               */
/* ------------------------------------------------------------------ */

/** Projects whose data this manager may see: only those they manage. */
export function managedProjectIds(db: Database, user: Actor): string[] {
  if (!hasRole(user, "project_manager")) return [];
  return db.projects.filter((p) => p.managerId === user.employeeId).map((p) => p.id);
}

/** People assigned to any project the manager manages, plus direct reports. */
export function teamMemberIds(db: Database, user: Actor): string[] {
  if (!hasRole(user, "project_manager")) return [];
  const projects = new Set(managedProjectIds(db, user));
  const ids = new Set<string>();
  for (const a of db.assignments) if (projects.has(a.projectId)) ids.add(a.employeeId);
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
  const myProjects = new Set(db.assignments.filter((a) => a.employeeId === employeeId).map((a) => a.projectId));
  const ids = new Set<string>();
  for (const a of db.assignments) {
    const project = db.projects.find((p) => p.id === a.projectId);
    if (myProjects.has(a.projectId) && !project?.isInternal) ids.add(a.employeeId);
  }
  ids.delete(employeeId);
  return [...ids];
}

/* ------------------------------------------------------------------ */
/* Employee profiles (feature 2)                                       */
/* ------------------------------------------------------------------ */

/**
 * Roles this user may give to someone else. HR gives everyday roles; only an
 * IT admin gives the HR and IT admin roles, so HR cannot make itself admin.
 * Nobody changes their own roles.
 */
export function rolesGrantableBy(user: Pick<SessionUser, "roles">): Role[] {
  const grantable = new Set<Role>();
  if (hasRole(user, "hr")) for (const r of ["employee", "project_manager", "department_head"] as const) grantable.add(r);
  if (hasRole(user, "it_admin")) for (const r of ["hr", "it_admin"] as const) grantable.add(r);
  return ROLES.filter((r) => grantable.has(r));
}

/* ------------------------------------------------------------------ */
/* Department head scope (features 3 and 8)                            */
/* ------------------------------------------------------------------ */

/** Departments this user heads. */
export function headedDepartmentIds(db: Database, user: Actor): string[] {
  if (!hasRole(user, "department_head")) return [];
  return db.departments.filter((d) => d.headId === user.employeeId).map((d) => d.id);
}

/** Employees in the departments this user heads, excluding the head. */
export function departmentEmployeeIds(db: Database, user: Actor): string[] {
  const departments = new Set(headedDepartmentIds(db, user));
  return db.employees.filter((e) => departments.has(e.departmentId) && e.id !== user.employeeId).map((e) => e.id);
}

/** Projects owned by the departments this user heads. */
export function departmentProjectIds(db: Database, user: Actor): string[] {
  const departments = new Set(headedDepartmentIds(db, user));
  return db.projects.filter((p) => departments.has(p.departmentId)).map((p) => p.id);
}

/** Feature 3: the head of the project's department adds and removes people. */
export function canAssignMembers(db: Database, user: Actor, projectId: string): boolean {
  return hasPermission(user, "project:assign_members") && departmentProjectIds(db, user).includes(projectId);
}

/* ------------------------------------------------------------------ */
/* Project roles and connector access (features 4, 5 and 6)            */
/* ------------------------------------------------------------------ */

/** Feature 4: only the project's manager sets project roles. */
export function canSetProjectRole(db: Database, user: Actor, projectId: string): boolean {
  return hasPermission(user, "project:assign_role") && managedProjectIds(db, user).includes(projectId);
}

/**
 * Feature 5: the project's manager may request access for someone assigned
 * to that project.
 */
export function canRequestConnectorAccess(db: Database, user: Actor, employeeId: string, projectId: string): boolean {
  return (
    hasPermission(user, "connector:request") &&
    managedProjectIds(db, user).includes(projectId) &&
    db.assignments.some((a) => a.projectId === projectId && a.employeeId === employeeId)
  );
}

/**
 * Feature 6: IT decides, but never a request they raised or one that would
 * give themselves access.
 */
export function canDecideAccessRequest(
  user: Actor,
  request: Pick<ConnectorAccessRequest, "requestedBy" | "employeeId">,
): boolean {
  return (
    hasPermission(user, "connector:decide") &&
    request.requestedBy !== user.employeeId &&
    request.employeeId !== user.employeeId
  );
}
