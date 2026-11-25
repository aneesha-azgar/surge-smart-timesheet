import { formatDateRange } from "../domain/dates";
import { formatDays, pluralise } from "../domain/format";
import {
  countTeamLeaveClashes,
  LEAVE_PORTION_LABEL,
  LEAVE_TYPE_LABEL,
  leaveBalances,
  validateLeaveRequest,
  type LeaveRequestInput,
} from "../domain/leave";
import type { ActionResult, LeaveRecord } from "../domain/types";
import { canTransitionLeave } from "../domain/workflow";
import { hasPermission, projectColleagueIds } from "../auth/permissions";
import type { CommandContext } from "./timesheet-commands";
import { employeeById, fail, nameOf, nextId, NOT_FOUND, notify, ok, recordAudit } from "./support";

export function requestLeave(
  ctx: CommandContext & { today: string },
  input: LeaveRequestInput,
): ActionResult<{ leaveId: string; clashes: number }> {
  const { db, actor } = ctx;
  if (!hasPermission(actor, "leave:own")) return fail(NOT_FOUND);
  const employee = employeeById(db, actor.employeeId);
  if (!employee) return fail(NOT_FOUND);

  const year = Number((input.startDate || ctx.today).slice(0, 4)) || Number(ctx.today.slice(0, 4));
  const result = validateLeaveRequest(input, {
    employee,
    today: ctx.today,
    balances: leaveBalances(employee, db.entitlements, db.leave, year),
    existing: db.leave,
  });
  if (!result.ok) return fail("Check the highlighted fields.", result.errors);

  const value = result.value;
  const record: LeaveRecord = {
    id: nextId(db, "lv"),
    employeeId: actor.employeeId,
    type: value.type,
    startDate: value.startDate,
    endDate: value.endDate,
    portion: value.portion,
    status: "pending",
    reason: value.reason,
    requestedAt: ctx.now,
    decidedBy: null,
    decidedAt: null,
    decisionNote: "",
  };
  db.leave.push(record);

  const range = formatDateRange(value.startDate, value.endDate);
  const portion = value.portion === "full" ? "" : ` (${LEAVE_PORTION_LABEL[value.portion].toLowerCase()})`;
  if (employee.managerId) {
    notify(
      db,
      employee.managerId,
      ctx.now,
      "Leave request",
      `${employee.name} requested ${LEAVE_TYPE_LABEL[value.type].toLowerCase()} for ${range}${portion}.`,
      "/approvals",
    );
  }
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "leave.requested",
    subjectType: "leave",
    subjectId: record.id,
    summary: `Requested ${LEAVE_TYPE_LABEL[value.type].toLowerCase()} for ${range}${portion} (${formatDays(value.days)}).`,
  });

  const clashes = countTeamLeaveClashes(
    db.leave,
    projectColleagueIds(db, actor.employeeId),
    actor.employeeId,
    value.startDate,
    value.endDate,
  );
  const approver = employee.managerId ? nameOf(db, employee.managerId) : "your manager";
  const clashNote = clashes > 0 ? ` ${pluralise(clashes, "teammate is", "teammates are")} also away then.` : "";
  return ok(`Leave request sent to ${approver}.${clashNote}`, { leaveId: record.id, clashes });
}

export function cancelLeave(ctx: CommandContext, input: { leaveId: string }): ActionResult {
  const { db, actor } = ctx;
  const record = db.leave.find((l) => l.id === input.leaveId && l.employeeId === actor.employeeId);
  if (!record) return fail(NOT_FOUND);
  if (record.status !== "pending" || !canTransitionLeave(record.status, "cancelled")) {
    return fail("Only pending requests can be withdrawn. Contact your manager to change approved leave.");
  }
  record.status = "cancelled";
  record.decidedAt = ctx.now;
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "leave.withdrawn",
    subjectType: "leave",
    subjectId: record.id,
    summary: `Withdrew leave request for ${formatDateRange(record.startDate, record.endDate)}.`,
  });
  return ok("Leave request withdrawn");
}
