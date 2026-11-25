import { daysBetweenInclusive, isValidISODate, rangesOverlap, weekdayIndex } from "./dates";
import type { Employee, ISODate, LeaveEntitlement, LeavePortion, LeaveRecord, LeaveType } from "./types";

export const LEAVE_TYPE_LABEL: Record<LeaveType, string> = {
  annual: "Annual leave",
  casual: "Casual leave",
  sick: "Sick leave",
};

export const LEAVE_PORTION_LABEL: Record<LeavePortion, string> = {
  full: "Full day",
  am: "Morning",
  pm: "Afternoon",
};

/** Working days covered by a leave record, using the employee's work pattern. */
export function leaveWorkingDays(
  employee: Pick<Employee, "workPattern">,
  record: Pick<LeaveRecord, "startDate" | "endDate" | "portion">,
): number {
  const working = daysBetweenInclusive(record.startDate, record.endDate).filter(
    (d) => (employee.workPattern[weekdayIndex(d)] ?? 0) > 0,
  ).length;
  if (record.portion !== "full") return working > 0 ? 0.5 : 0;
  return working;
}

export interface LeaveBalance {
  type: LeaveType;
  entitlement: number;
  /** Approved days (taken or booked). */
  approved: number;
  /** Days requested and awaiting a decision. */
  pending: number;
  /** Days still available to request: entitlement - approved - pending. */
  available: number;
}

export function leaveBalances(
  employee: Employee,
  entitlements: readonly LeaveEntitlement[],
  leave: readonly LeaveRecord[],
  year: number,
): LeaveBalance[] {
  const types: LeaveType[] = ["annual", "casual", "sick"];
  return types.map((type) => {
    const entitlement = entitlements.find((e) => e.employeeId === employee.id && e.type === type)?.days ?? 0;
    const mine = leave.filter(
      (l) => l.employeeId === employee.id && l.type === type && Number(l.startDate.slice(0, 4)) === year,
    );
    const approved = mine.filter((l) => l.status === "approved").reduce((s, l) => s + leaveWorkingDays(employee, l), 0);
    const pending = mine.filter((l) => l.status === "pending").reduce((s, l) => s + leaveWorkingDays(employee, l), 0);
    return { type, entitlement, approved, pending, available: Math.max(0, entitlement - approved - pending) };
  });
}

export interface LeaveRequestInput {
  type: string;
  startDate: string;
  endDate: string;
  portion: string;
  reason: string;
}

export interface ValidatedLeaveRequest {
  type: LeaveType;
  startDate: ISODate;
  endDate: ISODate;
  portion: LeavePortion;
  reason: string;
  days: number;
}

export function validateLeaveRequest(
  input: LeaveRequestInput,
  context: {
    employee: Employee;
    today: ISODate;
    balances: readonly LeaveBalance[];
    existing: readonly LeaveRecord[];
  },
): { ok: true; value: ValidatedLeaveRequest } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const type = input.type as LeaveType;
  const portion = input.portion as LeavePortion;
  if (!(type in LEAVE_TYPE_LABEL)) errors.type = "Choose a leave type.";
  if (!(portion in LEAVE_PORTION_LABEL)) errors.portion = "Choose full day, morning or afternoon.";
  if (!isValidISODate(input.startDate)) errors.startDate = "Choose a valid start date.";
  if (!isValidISODate(input.endDate)) errors.endDate = "Choose a valid end date.";
  if (input.reason.length > 300) errors.reason = "Keep the note under 300 characters.";

  if (!errors.startDate && !errors.endDate) {
    if (input.endDate < input.startDate) errors.endDate = "End date must be on or after the start date.";
    // Sick leave may be recorded retrospectively; planned leave may not.
    if (type !== "sick" && input.startDate < context.today) {
      errors.startDate = "Planned leave must start today or later.";
    }
    if (portion !== "full" && input.startDate !== input.endDate) {
      errors.portion = "Half-day leave must start and end on the same day.";
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const days = leaveWorkingDays(context.employee, { startDate: input.startDate, endDate: input.endDate, portion });
  if (days === 0) {
    return { ok: false, errors: { startDate: "The selected dates contain no scheduled working days." } };
  }
  const overlap = context.existing.find(
    (l) =>
      l.employeeId === context.employee.id &&
      (l.status === "pending" || l.status === "approved") &&
      rangesOverlap(l.startDate, l.endDate, input.startDate, input.endDate),
  );
  if (overlap) {
    return { ok: false, errors: { startDate: "You already have leave requested or approved on these dates." } };
  }
  const balance = context.balances.find((b) => b.type === type);
  if (balance && days > balance.available) {
    return {
      ok: false,
      errors: { type: `Only ${balance.available} ${LEAVE_TYPE_LABEL[type].toLowerCase()} days are available.` },
    };
  }
  return {
    ok: true,
    value: { type, startDate: input.startDate, endDate: input.endDate, portion, reason: input.reason.trim(), days },
  };
}

/**
 * How many other team members are already off (approved or pending) during a
 * date range. Only a count is shown to the requester - not names or leave
 * types - to protect colleagues' privacy.
 */
export function countTeamLeaveClashes(
  leave: readonly LeaveRecord[],
  teamMemberIds: readonly string[],
  requesterId: string,
  startDate: ISODate,
  endDate: ISODate,
): number {
  const people = new Set(
    leave
      .filter(
        (l) =>
          l.employeeId !== requesterId &&
          teamMemberIds.includes(l.employeeId) &&
          (l.status === "approved" || l.status === "pending") &&
          rangesOverlap(l.startDate, l.endDate, startDate, endDate),
      )
      .map((l) => l.employeeId),
  );
  return people.size;
}
