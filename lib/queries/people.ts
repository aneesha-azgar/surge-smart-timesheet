import { describeRoles, ROLE_LABEL } from "../domain/enums";
import type { Database, EmploymentType, ISODate, Role, SessionUser } from "../domain/types";
import { presentEmployeeStatus, type StatusPresentation } from "../domain/workflow";
import { hasPermission, rolesGrantableBy } from "../auth/permissions";

/**
 * People directory (feature 2). HR sees every profile; no timesheet hours,
 * leave or activity are included.
 */

export interface PersonRow {
  id: string;
  name: string;
  email: string;
  title: string;
  departmentName: string;
  managerName: string | null;
  employmentType: EmploymentType;
  roles: Role[];
  roleLabel: string;
  status: StatusPresentation;
  joinedOn: ISODate;
}

export interface PeopleDirectory {
  people: PersonRow[];
  departments: { id: string; name: string }[];
  /** Roles the viewer may give when creating or editing a profile. */
  grantableRoles: { value: Role; label: string }[];
  canCreate: boolean;
}

export function buildPeopleDirectory(db: Database, user: SessionUser): PeopleDirectory {
  if (!hasPermission(user, "employee:list")) throw new Error("The people directory requires HR");
  const nameOf = (id: string | null) => (id ? (db.employees.find((e) => e.id === id)?.name ?? null) : null);
  const people = db.employees
    .map((e) => {
      const roles = db.accounts.find((a) => a.employeeId === e.id)?.roles ?? ["employee"];
      return {
        id: e.id,
        name: e.name,
        email: e.email,
        title: e.title,
        departmentName: db.departments.find((d) => d.id === e.departmentId)?.name ?? "Unknown",
        managerName: nameOf(e.managerId),
        employmentType: e.employmentType,
        roles: [...roles],
        roleLabel: describeRoles(roles),
        status: presentEmployeeStatus(e.status),
        joinedOn: e.joinedOn,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    people,
    departments: db.departments.map((d) => ({ id: d.id, name: d.name })),
    grantableRoles: rolesGrantableBy(user).map((value) => ({ value, label: ROLE_LABEL[value] })),
    canCreate: hasPermission(user, "employee:create"),
  };
}
