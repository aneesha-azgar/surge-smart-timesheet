import { PROJECT_ROLE_LABEL } from "../domain/enums";
import type { Database, ProjectRole, SessionUser } from "../domain/types";
import {
  canAssignMembers,
  canSetProjectRole,
  departmentProjectIds,
  hasPermission,
  managedProjectIds,
} from "../auth/permissions";

/**
 * Staffing (features 3 and 4). A department head sees the projects their
 * departments own; a project manager sees the projects they manage. Planned
 * hours only - never recorded hours.
 */

export interface StaffingMemberRow {
  assignmentId: string;
  employeeId: string;
  name: string;
  title: string;
  projectRole: ProjectRole | null;
  projectRoleLabel: string;
  hoursPerWeek: number;
  isProjectManager: boolean;
}

export interface StaffingProject {
  id: string;
  code: string;
  name: string;
  colour: string;
  departmentName: string;
  managerName: string;
  plannedHoursPerWeek: number;
  members: StaffingMemberRow[];
  /** Feature 3: the viewer heads the owning department. */
  canAssignMembers: boolean;
  /** Feature 4: the viewer manages the project. */
  canSetRoles: boolean;
}

export interface StaffingOverview {
  projects: StaffingProject[];
}

export function buildStaffingOverview(db: Database, user: SessionUser): StaffingOverview {
  if (!hasPermission(user, "project:assign_members") && !hasPermission(user, "project:assign_role")) {
    throw new Error("Staffing requires a department head or project manager");
  }
  const inScope = new Set([...departmentProjectIds(db, user), ...managedProjectIds(db, user)]);
  const employee = (id: string) => db.employees.find((e) => e.id === id);

  const projects = db.projects
    .filter((p) => inScope.has(p.id))
    .map((p) => {
      const members = db.assignments
        .filter((a) => a.projectId === p.id)
        .map((a) => ({
          assignmentId: a.id,
          employeeId: a.employeeId,
          name: employee(a.employeeId)?.name ?? "Unknown",
          title: employee(a.employeeId)?.title ?? "",
          projectRole: a.projectRole,
          projectRoleLabel: a.projectRole
            ? PROJECT_ROLE_LABEL[a.projectRole]
            : a.employeeId === p.managerId
              ? "Project manager"
              : "Not set",
          hoursPerWeek: a.hoursPerWeek,
          isProjectManager: a.employeeId === p.managerId,
        }))
        .sort((a, b) => Number(b.isProjectManager) - Number(a.isProjectManager) || a.name.localeCompare(b.name));
      return {
        id: p.id,
        code: p.code,
        name: p.name,
        colour: p.colour,
        departmentName: db.departments.find((d) => d.id === p.departmentId)?.name ?? "Unknown",
        managerName: employee(p.managerId)?.name ?? "Unknown",
        plannedHoursPerWeek: members.reduce((sum, m) => sum + m.hoursPerWeek, 0),
        members,
        canAssignMembers: canAssignMembers(db, user, p.id),
        canSetRoles: canSetProjectRole(db, user, p.id),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return { projects };
}
