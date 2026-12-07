import { addDays, formatShortDate, formatTime } from "./dates";
import type {
  AccessRequestStatus,
  EmployeeStatus,
  GrantStatus,
  ISODate,
  LeaveStatus,
  ProjectReview,
  ProjectReviewStatus,
  TimesheetStatus,
  WeeklyTimesheet,
  WorkflowConfig,
} from "./types";

/**
 * Timesheet approval workflow
 *
 *   draft ──submit──▶ submitted ──all PM project reviews approved──▶ approved
 *     ▲                   │
 *     │                   └─any PM requests changes─▶ changes_requested
 *     └──────────── employee edits & resubmits ◀──────────┘
 *
 * Each project manager reviews only their own project's part of a timesheet
 * (project-scoped access). Optional HR final review is a configuration flag
 * because the client has not confirmed the approval chain.
 */

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export function isTimesheetEditable(status: TimesheetStatus | undefined): boolean {
  return status === undefined || status === "draft" || status === "changes_requested";
}

export function canSubmit(status: TimesheetStatus | undefined): boolean {
  return isTimesheetEditable(status);
}

export function deriveStatusFromReviews(reviews: readonly ProjectReview[]): TimesheetStatus {
  if (reviews.length === 0) return "submitted";
  if (reviews.some((r) => r.status === "changes_requested")) return "changes_requested";
  if (reviews.every((r) => r.status === "approved")) return "approved";
  return "submitted";
}

export function createSubmission(
  timesheet: WeeklyTimesheet,
  projectIds: readonly string[],
  submittedAt: string,
  employeeNote: string,
): WeeklyTimesheet {
  if (!canSubmit(timesheet.status)) {
    throw new WorkflowError(`A ${timesheet.status} timesheet cannot be submitted again.`);
  }
  if (projectIds.length === 0) {
    throw new WorkflowError("Add at least one time entry before submitting.");
  }
  return {
    ...timesheet,
    status: "submitted",
    submittedAt,
    employeeNote,
    // Resubmission resets every project review: entries may have changed.
    projectReviews: [...new Set(projectIds)].map((projectId) => ({
      projectId,
      status: "pending" as const,
      reviewerId: null,
      note: "",
      decidedAt: null,
    })),
  };
}

export function applyProjectReview(
  timesheet: WeeklyTimesheet,
  input: {
    projectId: string;
    decision: Exclude<ProjectReviewStatus, "pending">;
    reviewerId: string;
    note: string;
    decidedAt: string;
  },
): WeeklyTimesheet {
  if (timesheet.status !== "submitted") {
    throw new WorkflowError("Only submitted timesheets can be reviewed.");
  }
  const review = timesheet.projectReviews.find((r) => r.projectId === input.projectId);
  if (!review) throw new WorkflowError("This timesheet has no entries for that project.");
  if (review.status !== "pending") throw new WorkflowError("This project has already been reviewed.");
  if (input.decision === "changes_requested" && input.note.trim().length < 5) {
    throw new WorkflowError("Explain what needs to change (at least 5 characters).");
  }
  const projectReviews = timesheet.projectReviews.map((r) =>
    r.projectId === input.projectId
      ? {
          ...r,
          status: input.decision,
          reviewerId: input.reviewerId,
          note: input.note.trim(),
          decidedAt: input.decidedAt,
        }
      : r,
  );
  return { ...timesheet, projectReviews, status: deriveStatusFromReviews(projectReviews) };
}

export interface StatusPresentation {
  label: string;
  detail: string;
  tone: Tone;
}

export function submissionDeadline(weekStart: ISODate, workflow: WorkflowConfig): { date: ISODate; time: string } {
  return { date: addDays(weekStart, workflow.submissionDeadline.weekday), time: workflow.submissionDeadline.time };
}

export function formatSubmissionDeadline(weekStart: ISODate, workflow: WorkflowConfig): string {
  const { date, time } = submissionDeadline(weekStart, workflow);
  return `${formatShortDate(date)}, ${formatTime(time)}`;
}

export function presentTimesheetStatus(
  timesheet: Pick<WeeklyTimesheet, "status" | "projectReviews"> | undefined,
  workflow: WorkflowConfig,
  weekStart: ISODate,
): StatusPresentation {
  const status = timesheet?.status ?? "draft";
  switch (status) {
    case "draft":
      return { label: "Draft", detail: `Due ${formatSubmissionDeadline(weekStart, workflow)}`, tone: "neutral" };
    case "submitted": {
      const reviews = timesheet?.projectReviews ?? [];
      const approved = reviews.filter((r) => r.status === "approved").length;
      return {
        label: "Submitted",
        detail:
          approved > 0
            ? `${approved} of ${reviews.length} project reviews approved`
            : "Awaiting project manager review",
        tone: "info",
      };
    }
    case "changes_requested":
      return { label: "Changes requested", detail: "Update and resubmit your week", tone: "warning" };
    case "approved":
      return workflow.hrFinalReview
        ? { label: "PM approved", detail: "HR final review pending", tone: "success" }
        : { label: "Approved", detail: "All project reviews complete", tone: "success" };
  }
}

/* ------------------------------------------------------------------ */
/* Leave                                                               */
/* ------------------------------------------------------------------ */

const LEAVE_TRANSITIONS: Record<LeaveStatus, readonly LeaveStatus[]> = {
  pending: ["approved", "rejected", "cancelled"],
  approved: ["cancelled"],
  rejected: [],
  cancelled: [],
};

export function canTransitionLeave(from: LeaveStatus, to: LeaveStatus): boolean {
  return LEAVE_TRANSITIONS[from].includes(to);
}

export function presentLeaveStatus(status: LeaveStatus): StatusPresentation {
  switch (status) {
    case "pending":
      return { label: "Pending", detail: "Awaiting manager decision", tone: "warning" };
    case "approved":
      return { label: "Approved", detail: "", tone: "success" };
    case "rejected":
      return { label: "Declined", detail: "", tone: "danger" };
    case "cancelled":
      return { label: "Cancelled", detail: "", tone: "neutral" };
  }
}

/* ------------------------------------------------------------------ */
/* Sprint 01 state machines                                            */
/*                                                                     */
/* Every status change goes through a transition table. Services call  */
/* canTransition() before writing, so an invalid change is impossible  */
/* whichever screen or action asks for it.                             */
/* ------------------------------------------------------------------ */

export type TransitionTable<S extends string> = Record<S, readonly S[]>;

export function canTransition<S extends string>(table: TransitionTable<S>, from: S, to: S): boolean {
  return table[from].includes(to);
}

/** Feature 5 and 6: pending ─▶ approved | rejected (IT) | cancelled (requester). */
export const ACCESS_REQUEST_TRANSITIONS: TransitionTable<AccessRequestStatus> = {
  pending: ["approved", "rejected", "cancelled"],
  approved: [],
  rejected: [],
  cancelled: [],
};

/** A grant ends by revocation; a new request creates a new grant. */
export const GRANT_TRANSITIONS: TransitionTable<GrantStatus> = {
  active: ["revoked"],
  revoked: [],
};

/** Feature 2: HR deactivates leavers instead of deleting them, so history stays intact. */
export const EMPLOYEE_STATUS_TRANSITIONS: TransitionTable<EmployeeStatus> = {
  active: ["inactive"],
  inactive: ["active"],
};

export function presentAccessRequestStatus(status: AccessRequestStatus): StatusPresentation {
  switch (status) {
    case "pending":
      return { label: "Pending", detail: "Awaiting IT decision", tone: "warning" };
    case "approved":
      return { label: "Approved", detail: "", tone: "success" };
    case "rejected":
      return { label: "Rejected", detail: "", tone: "danger" };
    case "cancelled":
      return { label: "Cancelled", detail: "", tone: "neutral" };
  }
}

export function presentEmployeeStatus(status: EmployeeStatus): StatusPresentation {
  return status === "active"
    ? { label: "Active", detail: "", tone: "success" }
    : { label: "Inactive", detail: "Cannot sign in", tone: "neutral" };
}

export class WorkflowError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkflowError";
  }
}
