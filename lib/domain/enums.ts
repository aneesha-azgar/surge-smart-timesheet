/**
 * Closed sets of values shared by the domain types, the Zod input schemas
 * and the UI. Each list is the single source of truth: the TypeScript type is
 * derived from it, so adding a value here updates validation and types at
 * once.
 */

/**
 * System roles. Every account is an employee, so `roles` always contains
 * "employee"; the other roles add responsibilities on top.
 */
export const ROLES = ["employee", "project_manager", "department_head", "hr", "it_admin"] as const;
export type Role = (typeof ROLES)[number];

/** Activity sources, also called connectors (feature 5 and 6 grant access to them). */
export const ACTIVITY_SOURCES = ["outlook", "jira", "github"] as const;
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number];

export const EMPLOYMENT_TYPES = ["permanent", "contract"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYEE_STATUSES = ["active", "inactive"] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

/** A person's role inside one project (feature 4). Not a system role. */
export const PROJECT_ROLES = [
  "tech_lead",
  "developer",
  "qa_engineer",
  "designer",
  "business_analyst",
  "data_engineer",
  "devops_engineer",
] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const ACCESS_REQUEST_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;
export type AccessRequestStatus = (typeof ACCESS_REQUEST_STATUSES)[number];

export const GRANT_STATUSES = ["active", "revoked"] as const;
export type GrantStatus = (typeof GRANT_STATUSES)[number];

/* ------------------------------------------------------------------ */
/* Labels shown in the UI                                              */
/* ------------------------------------------------------------------ */

export const ROLE_LABEL: Record<Role, string> = {
  employee: "Employee",
  project_manager: "Project manager",
  department_head: "Department head",
  hr: "HR",
  it_admin: "IT admin",
};

/** "Project manager · Department head", or "Employee" when there is nothing else. */
export function describeRoles(roles: readonly Role[]): string {
  const extra = ROLES.filter((r) => r !== "employee" && roles.includes(r));
  return extra.length === 0 ? ROLE_LABEL.employee : extra.map((r) => ROLE_LABEL[r]).join(" · ");
}

export const PROJECT_ROLE_LABEL: Record<ProjectRole, string> = {
  tech_lead: "Tech lead",
  developer: "Developer",
  qa_engineer: "QA engineer",
  designer: "Designer",
  business_analyst: "Business analyst",
  data_engineer: "Data engineer",
  devops_engineer: "DevOps engineer",
};

/** What the scope of a connector grant means for each source. */
export const CONNECTOR_SCOPE_HINT: Record<ActivitySource, string> = {
  outlook: "Calendar only. Leave the scope empty.",
  jira: "The Jira project key, for example ATL.",
  github: "The repository name, for example atlas-api.",
};
