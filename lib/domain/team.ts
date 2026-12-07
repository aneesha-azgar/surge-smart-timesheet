import { isWeekend, weekDates } from "./dates";
import { leaveOnDate, scheduledMinutes } from "./timesheet";
import type { Employee, ProjectAssignment, ISODate, LeaveRecord, LeaveType } from "./types";

export type DayAvailabilityState =
  | "available"
  | "partial_leave"
  | "leave"
  | "pending_leave"
  | "not_scheduled"
  | "weekend";

export interface DayAvailability {
  date: ISODate;
  state: DayAvailabilityState;
  scheduledMinutes: number;
  availableMinutes: number;
  /** Only populated when the viewer is allowed to see the leave type. */
  leaveType: LeaveType | null;
  /** Approved partial leave or pending request portion, for labelling. */
  portion: "full" | "am" | "pm" | null;
}

export function dayAvailability(
  employee: Employee,
  date: ISODate,
  leave: readonly LeaveRecord[],
  options: { revealLeaveType: boolean; includePending: boolean },
): DayAvailability {
  const scheduled = scheduledMinutes(employee, date);
  const base = { date, scheduledMinutes: scheduled, leaveType: null, portion: null } as const;
  if (scheduled === 0) {
    return { ...base, state: isWeekend(date) ? "weekend" : "not_scheduled", availableMinutes: 0 };
  }
  const approved = leaveOnDate(leave, employee.id, date, ["approved"]);
  if (approved) {
    const full = approved.portion === "full";
    return {
      ...base,
      state: full ? "leave" : "partial_leave",
      availableMinutes: full ? 0 : Math.round(scheduled / 2),
      leaveType: options.revealLeaveType ? approved.type : null,
      portion: approved.portion,
    };
  }
  if (options.includePending) {
    const pending = leaveOnDate(leave, employee.id, date, ["pending"]);
    if (pending) {
      return {
        ...base,
        state: "pending_leave",
        availableMinutes: scheduled,
        leaveType: options.revealLeaveType ? pending.type : null,
        portion: pending.portion,
      };
    }
  }
  return { ...base, state: "available", availableMinutes: scheduled };
}

export interface MemberWeekAvailability {
  employeeId: string;
  days: DayAvailability[];
  scheduledMinutes: number;
  availableMinutes: number;
  /** Allocation to every project (used only to detect over-allocation). */
  totalAllocatedMinutes: number;
  /** Allocation to the projects the viewer manages. */
  inScopeAllocatedMinutes: number;
  conflict: CapacityConflict | null;
}

export type CapacityConflictKind = "over_allocated" | "leave_reduces_capacity";

export interface CapacityConflict {
  kind: CapacityConflictKind;
  allocatedMinutes: number;
  availableMinutes: number;
}

export function memberWeekAvailability(
  employee: Employee,
  weekStart: ISODate,
  leave: readonly LeaveRecord[],
  allocations: readonly ProjectAssignment[],
  inScopeProjectIds: readonly string[],
  options: { revealLeaveType: boolean; includePending: boolean },
): MemberWeekAvailability {
  const days = weekDates(weekStart).map((d) => dayAvailability(employee, d, leave, options));
  const scheduled = days.reduce((s, d) => s + d.scheduledMinutes, 0);
  const available = days.reduce((s, d) => s + d.availableMinutes, 0);
  const mine = allocations.filter((a) => a.employeeId === employee.id);
  const totalAllocated = mine.reduce((s, a) => s + a.hoursPerWeek * 60, 0);
  const inScope = mine
    .filter((a) => inScopeProjectIds.includes(a.projectId))
    .reduce((s, a) => s + a.hoursPerWeek * 60, 0);

  let conflict: CapacityConflict | null = null;
  if (totalAllocated > available) {
    conflict = {
      kind: totalAllocated > scheduled ? "over_allocated" : "leave_reduces_capacity",
      allocatedMinutes: totalAllocated,
      availableMinutes: available,
    };
  }
  return {
    employeeId: employee.id,
    days,
    scheduledMinutes: scheduled,
    availableMinutes: available,
    totalAllocatedMinutes: totalAllocated,
    inScopeAllocatedMinutes: inScope,
    conflict,
  };
}

export interface CapacitySummary {
  members: number;
  availableMinutes: number;
  scheduledMinutes: number;
  inScopeAllocatedMinutes: number;
  peopleOnLeave: number;
  conflicts: number;
}

export function summariseCapacity(weeks: readonly MemberWeekAvailability[], focusDate: ISODate): CapacitySummary {
  return {
    members: weeks.length,
    availableMinutes: weeks.reduce((s, w) => s + w.availableMinutes, 0),
    scheduledMinutes: weeks.reduce((s, w) => s + w.scheduledMinutes, 0),
    inScopeAllocatedMinutes: weeks.reduce((s, w) => s + w.inScopeAllocatedMinutes, 0),
    peopleOnLeave: weeks.filter((w) =>
      w.days.some((d) => d.date === focusDate && (d.state === "leave" || d.state === "partial_leave")),
    ).length,
    conflicts: weeks.filter((w) => w.conflict !== null).length,
  };
}
