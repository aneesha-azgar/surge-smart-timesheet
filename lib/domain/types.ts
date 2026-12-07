/**
 * Core domain model for Surge Smart Timesheets.
 *
 * Conventions
 * - Dates are ISO calendar dates ("YYYY-MM-DD") and times are local "HH:mm"
 *   strings. Avoiding Date objects in the model keeps server and client
 *   rendering identical (no time-zone drift, no hydration mismatches).
 * - Durations are stored as whole minutes.
 * - Timestamps are local "YYYY-MM-DDTHH:mm" strings.
 * - Closed sets of values (roles, statuses, sources) live in ./enums.ts.
 */

import type {
  AccessRequestStatus,
  ActivitySource,
  EmployeeStatus,
  EmploymentType,
  GrantStatus,
  ProjectRole,
  Role,
} from "./enums";

export type {
  AccessRequestStatus,
  ActivitySource,
  EmployeeStatus,
  EmploymentType,
  GrantStatus,
  ProjectRole,
  Role,
} from "./enums";

export type ISODate = string;
export type LocalTime = string;

export interface Department {
  id: string;
  name: string;
  /**
   * Department head: assigns people to the department's projects (feature 3)
   * and approves timesheets (feature 8).
   */
  headId: string | null;
}

export interface Employee {
  id: string;
  name: string;
  /** Work email. Unique; sign-in (feature 1) maps the identity to the employee by this address. */
  email: string;
  title: string;
  departmentId: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  joinedOn: ISODate;
  /** Expected minutes per weekday, Monday (index 0) to Sunday (index 6). */
  workPattern: readonly [number, number, number, number, number, number, number];
  /** Reporting manager - approves leave (assumption, see docs). */
  managerId: string | null;
}

export interface UserAccount {
  id: string;
  employeeId: string;
  /** Always contains "employee"; other roles add responsibilities. */
  roles: Role[];
}

export interface Project {
  id: string;
  code: string;
  name: string;
  client: string;
  /** Owning department: its head staffs the project (feature 3). */
  departmentId: string;
  managerId: string;
  /** Total budgeted hours for the project. */
  budgetHours: number;
  /** Hours the plan expected to be used by the current date. */
  plannedToDateHours: number;
  /** Approved hours recorded before the weeks held in the demo store. */
  historicalRecordedHours: number;
  /** Hex for the small identity dot only - never used for text. */
  colour: string;
  isInternal: boolean;
}

/**
 * A person on a project. The department head creates it (feature 3); the
 * project manager sets the project role (feature 4). Removing someone from a
 * project deletes the record and writes an audit event.
 */
export interface ProjectAssignment {
  id: string;
  employeeId: string;
  projectId: string;
  /** Planned hours per week on this project. */
  hoursPerWeek: number;
  /** Null until the project manager sets it. */
  projectRole: ProjectRole | null;
  assignedBy: string;
  assignedAt: string;
}

/**
 * A project manager's request for an employee to be connected to a source
 * (feature 5), decided by IT (feature 6).
 */
export interface ConnectorAccessRequest {
  id: string;
  /** The employee who would be connected. */
  employeeId: string;
  /** The project the access is for; the requester manages it. */
  projectId: string;
  connector: ActivitySource;
  /** Jira project key or GitHub repository; empty for the Outlook calendar. */
  scope: string;
  justification: string;
  status: AccessRequestStatus;
  requestedBy: string;
  requestedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string;
}

/**
 * Permission for a source to produce suggestions for one employee. Created
 * when IT approves a request; seeded grants have no request.
 */
export interface ConnectorGrant {
  id: string;
  employeeId: string;
  connector: ActivitySource;
  scope: string;
  /** Null for organisation-wide grants such as the Outlook calendar. */
  projectId: string | null;
  requestId: string | null;
  status: GrantStatus;
  grantedBy: string;
  grantedAt: string;
  revokedAt: string | null;
}

/** How a suggested duration was derived. */
export type DurationBasis =
  /** Calendar event with a start and end time - the duration is known. */
  | "calendar_event"
  /** Jira / GitHub activity: proves something happened, not how long it took. */
  | "activity_signal";

export type Confidence = "high" | "medium" | "low";

export type SuggestionStatus = "pending" | "accepted" | "edited" | "rejected" | "duplicate";

export interface ActivitySuggestion {
  id: string;
  employeeId: string;
  source: ActivitySource;
  /** Reference in the source system, e.g. "ATL-521" or "atlas-api#214". */
  sourceRef: string;
  title: string;
  date: ISODate;
  start: LocalTime | null;
  end: LocalTime | null;
  projectId: string | null;
  /** Normalised task key used for duplicate detection, e.g. "ATL-521". */
  taskKey: string | null;
  taskLabel: string;
  /** Suggested minutes, or null when the source cannot know the duration. */
  suggestedMinutes: number | null;
  durationBasis: DurationBasis;
  confidence: Confidence;
  /** Plain-language explanation of why the suggestion exists. */
  reason: string;
  /** The individual metadata signals behind the suggestion. */
  signals: string[];
  status: SuggestionStatus;
  resultingEntryId: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
}

export type EntryOrigin = "manual" | "suggestion";

export interface TimeEntry {
  id: string;
  employeeId: string;
  date: ISODate;
  projectId: string;
  taskKey: string | null;
  taskLabel: string;
  minutes: number;
  note: string;
  origin: EntryOrigin;
  source: ActivitySource | null;
  sourceSuggestionId: string | null;
}

export type TimesheetStatus = "draft" | "submitted" | "changes_requested" | "approved";

export type ProjectReviewStatus = "pending" | "approved" | "changes_requested";

/** A project manager's decision on their project's part of a timesheet. */
export interface ProjectReview {
  projectId: string;
  status: ProjectReviewStatus;
  reviewerId: string | null;
  note: string;
  decidedAt: string | null;
}

export interface WeeklyTimesheet {
  id: string;
  employeeId: string;
  weekStart: ISODate;
  status: TimesheetStatus;
  submittedAt: string | null;
  employeeNote: string;
  projectReviews: ProjectReview[];
}

export type LeaveType = "annual" | "casual" | "sick";
export type LeavePortion = "full" | "am" | "pm";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface LeaveRecord {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: ISODate;
  endDate: ISODate;
  portion: LeavePortion;
  status: LeaveStatus;
  reason: string;
  requestedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string;
}

export interface LeaveEntitlement {
  employeeId: string;
  type: LeaveType;
  days: number;
}

export interface AppNotification {
  id: string;
  employeeId: string;
  createdAt: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
}

/**
 * Every audit action, named `subject.verb` (past tense). Add new actions
 * here so the whole team uses the same names.
 */
export type AuditAction =
  | "suggestion.accepted"
  | "suggestion.edited_and_accepted"
  | "suggestion.rejected"
  | "suggestion.marked_covered"
  | "suggestion.undone"
  | "entry.created"
  | "entry.updated"
  | "entry.deleted"
  | "timesheet.submitted"
  | "timesheet.approved"
  | "timesheet.changes_requested"
  | "leave.requested"
  | "leave.withdrawn"
  | "leave.approved"
  | "leave.declined"
  | "reminder.sent"
  | "settings.source_enabled"
  | "settings.source_disabled"
  // Sprint 01
  | "employee.created"
  | "employee.updated"
  | "employee.deactivated"
  | "employee.reactivated"
  | "assignment.created"
  | "assignment.updated"
  | "assignment.removed"
  | "assignment.role_set"
  | "access_request.created"
  | "access_request.approved"
  | "access_request.rejected"
  | "access_request.cancelled"
  | "grant.revoked";

export type AuditSubjectType =
  | "suggestion"
  | "entry"
  | "timesheet"
  | "leave"
  | "settings"
  | "reminder"
  | "employee"
  | "assignment"
  | "access_request"
  | "grant";

export interface AuditEvent {
  id: string;
  at: string;
  actorEmployeeId: string;
  action: AuditAction;
  subjectType: AuditSubjectType;
  subjectId: string;
  summary: string;
}

export interface UserPreferences {
  employeeId: string;
  /** Source categories the employee allows to produce suggestions. */
  enabledSources: Record<ActivitySource, boolean>;
}

export interface WorkflowConfig {
  /**
   * Backlog: "routed to the project manager(s) for approval, then sent to HR
   * for final review". The client meeting lists the approval step as an open
   * question, so this stays configurable.
   */
  hrFinalReview: boolean;
  /** Weekly submission deadline: weekday index (0 = Monday) and local time. */
  submissionDeadline: { weekday: number; time: LocalTime };
}

export interface Database {
  departments: Department[];
  employees: Employee[];
  accounts: UserAccount[];
  projects: Project[];
  assignments: ProjectAssignment[];
  accessRequests: ConnectorAccessRequest[];
  grants: ConnectorGrant[];
  suggestions: ActivitySuggestion[];
  entries: TimeEntry[];
  timesheets: WeeklyTimesheet[];
  leave: LeaveRecord[];
  entitlements: LeaveEntitlement[];
  notifications: AppNotification[];
  audit: AuditEvent[];
  preferences: UserPreferences[];
  workflow: WorkflowConfig;
  sequence: number;
}

/** The authenticated principal, as resolved on the server. */
export interface SessionUser {
  accountId: string;
  employeeId: string;
  name: string;
  title: string;
  /** Always contains "employee". */
  roles: readonly Role[];
  isDemo: boolean;
}

export type ActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
