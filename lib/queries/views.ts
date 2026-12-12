import type { LeaveBalance } from "../domain/leave";
import type { CapacitySummary, CapacityConflict, DayAvailability } from "../domain/team";
import type { PendingSuggestionSummary, ProjectWeekRow, WeekSummary } from "../domain/timesheet";
import type {
  ActivitySource,
  Confidence,
  DurationBasis,
  EntryOrigin,
  EmploymentType,
  ISODate,
  LeavePortion,
  LeaveStatus,
  LeaveType,
  LocalTime,
  ProjectReviewStatus,
  Role,
  SuggestionStatus,
  TimesheetStatus,
} from "../domain/types";
import type { ProgressState } from "../domain/projects";
import type { StatusPresentation } from "../domain/workflow";

/**
 * Serialisable view models handed from Server Components to Client
 * Components. They contain only what the current user is allowed to see.
 */

export interface ProjectRef {
  id: string;
  code: string;
  name: string;
  colour: string;
}

export interface ViewerSummary {
  name: string;
  firstName: string;
  title: string;
  roles: Role[];
  /** Display label, e.g. "Project manager · Department head". */
  roleLabel: string;
}

export interface EntryView {
  id: string;
  date: ISODate;
  projectId: string;
  taskLabel: string;
  minutes: number;
  note: string;
  origin: EntryOrigin;
  source: ActivitySource | null;
}

export interface SuggestionView {
  id: string;
  source: ActivitySource;
  sourceRef: string;
  title: string;
  date: ISODate;
  start: LocalTime | null;
  end: LocalTime | null;
  project: ProjectRef | null;
  taskLabel: string;
  suggestedMinutes: number | null;
  durationBasis: DurationBasis;
  confidence: Confidence;
  reason: string;
  signals: string[];
  status: SuggestionStatus;
  rejectionReason: string | null;
  /** For pending items: an existing entry that already covers the work. */
  coveredBy: { entryId: string; taskLabel: string; minutes: number; date: ISODate } | null;
  /** For accepted items: the entry that was created. */
  resultingMinutes: number | null;
}

export interface LeaveView {
  id: string;
  type: LeaveType;
  typeLabel: string;
  startDate: ISODate;
  endDate: ISODate;
  portion: LeavePortion;
  days: number;
  status: LeaveStatus;
  reason: string;
  requestedAt: string;
  decidedByName: string | null;
  decisionNote: string;
}

export interface EmployeeWorkspace {
  viewer: ViewerSummary;
  today: ISODate;
  weekStart: ISODate;
  weekNumber: number;
  deadlineLabel: string;
  timesheet: {
    id: string;
    status: TimesheetStatus;
    presentation: StatusPresentation;
    editable: boolean;
    submittedAt: string | null;
    employeeNote: string;
    reviews: {
      projectId: string;
      projectName: string;
      status: ProjectReviewStatus;
      note: string;
      reviewerName: string | null;
    }[];
  };
  summary: WeekSummary;
  rows: ProjectWeekRow[];
  entries: EntryView[];
  projects: ProjectRef[];
  /** Who reviews each project's hours after submission (transparency). */
  reviewers: { projectId: string; reviewerName: string | null }[];
  allocations: { projectId: string; hoursPerWeek: number }[];
  suggestions: SuggestionView[];
  hiddenSourceCount: number;
  pending: PendingSuggestionSummary;
  leave: {
    year: number;
    balances: LeaveBalance[];
    upcoming: LeaveView[];
    pending: LeaveView[];
    history: LeaveView[];
    approverName: string | null;
    /** Count (never names) of teammates away per date, for clash hints. */
    teamAwayDates: Record<ISODate, number>;
  };
  enabledSources: Record<ActivitySource, boolean>;
  /** My last five weeks, oldest first, for the logged-vs-expected chart. */
  trend: { weekStart: ISODate; label: string; loggedMinutes: number; expectedMinutes: number }[];
}

/* ------------------------------------------------------------------ */

export type QueueItem =
  | {
      kind: "timesheet";
      id: string;
      timesheetId: string;
      employeeName: string;
      employeeTitle: string;
      weekLabel: string;
      projectCodes: string[];
      minutes: number;
      submittedAt: string;
      dueDate: ISODate;
      urgency: "overdue" | "due_today" | "upcoming";
    }
  | {
      kind: "leave";
      id: string;
      leaveId: string;
      employeeName: string;
      employeeTitle: string;
      typeLabel: string;
      dateLabel: string;
      days: number;
      startDate: ISODate;
      requestedAt: string;
      urgency: "overdue" | "due_today" | "upcoming";
    }
  | {
      kind: "conflict";
      id: string;
      employeeName: string;
      employeeTitle: string;
      weekLabel: string;
      detail: string;
      conflictKind: CapacityConflict["kind"];
    }
  | {
      kind: "missing";
      id: string;
      employeeId: string;
      employeeName: string;
      employeeTitle: string;
      weekStart: ISODate;
      weekLabel: string;
      dueLabel: string;
      reminderSentToday: boolean;
    };

export interface TimesheetReviewView {
  timesheetId: string;
  employeeName: string;
  employeeTitle: string;
  weekStart: ISODate;
  weekLabel: string;
  submittedAt: string | null;
  employeeNote: string;
  status: TimesheetStatus;
  projects: (ProjectRef & {
    reviewStatus: ProjectReviewStatus;
    reviewNote: string;
    minutes: number;
    entries: { id: string; date: ISODate; taskLabel: string; minutes: number; source: ActivitySource | null; note: string }[];
  })[];
  perDay: { date: ISODate; minutes: number; onApprovedLeave: boolean }[];
  totalMinutes: number;
  /** True when the employee also logged time on projects this viewer cannot see. */
  hasOtherProjects: boolean;
  pendingForViewer: boolean;
}

export interface LeaveReviewView {
  leaveId: string;
  employeeName: string;
  employeeTitle: string;
  typeLabel: string;
  startDate: ISODate;
  endDate: ISODate;
  dateLabel: string;
  portion: LeavePortion;
  days: number;
  reason: string;
  requestedAt: string;
  available: number;
  balanceAfter: number;
  overlapping: { name: string; dateLabel: string; status: "approved" | "pending" }[];
  allocatedHoursPerWeek: number;
}

export interface AvailabilityMemberView {
  employeeId: string;
  name: string;
  title: string;
  employmentType: EmploymentType;
  days: DayAvailability[];
  scheduledMinutes: number;
  availableMinutes: number;
  inScopeAllocatedMinutes: number;
  conflict: CapacityConflict | null;
}

export interface AvailabilityWeekView {
  weekStart: ISODate;
  label: string;
  members: AvailabilityMemberView[];
  summary: CapacitySummary;
}

export interface ProjectProgressView extends ProjectRef {
  client: string;
  budgetHours: number;
  plannedToDateHours: number;
  recordedHours: number;
  remainingBudgetHours: number;
  utilisation: number;
  weeklyAllocatedHours: number;
  state: ProgressState;
  note: string;
  teamSize: number;
}

export interface ManagerWorkspace {
  viewer: ViewerSummary;
  today: ISODate;
  weekStart: ISODate;
  managedProjects: ProjectRef[];
  kpis: {
    activeMembers: number;
    pendingTimesheetReviews: number;
    oldestSubmission: string | null;
    pendingLeaveReviews: number;
    nextLeaveStart: ISODate | null;
    availableToday: number;
    onLeaveToday: number;
    notScheduledToday: number;
  };
  queue: QueueItem[];
  timesheetReviews: TimesheetReviewView[];
  leaveReviews: LeaveReviewView[];
  availability: AvailabilityWeekView[];
  projects: ProjectProgressView[];
  report: {
    weekStart: ISODate;
    weekLabel: string;
    rows: { employeeId: string; name: string; perProject: Record<string, number>; total: number; status: TimesheetStatus | "not_submitted" }[];
  };
  recentDecisions: { id: string; at: string; summary: string; action: string }[];
  /** The last five weeks on these projects, oldest first, for the logged-vs-planned chart. */
  trend: { weekStart: ISODate; label: string; loggedMinutes: number; expectedMinutes: number }[];
  hrFinalReview: boolean;
}

export interface HeaderData {
  viewer: ViewerSummary;
  isDemo: boolean;
  today: ISODate;
  weekStart: ISODate;
  weekNumber: number;
  unread: number;
  notifications: { id: string; title: string; body: string; createdAt: string; href: string; read: boolean }[];
  /** Navigation badge counts. */
  badges: { suggestions: number; approvals: number };
}
