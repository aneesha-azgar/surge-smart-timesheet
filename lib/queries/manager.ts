import { describeRoles } from "../domain/enums";
import { addDays, formatDateRange, formatDayMonth, formatWeekRange, rangesOverlap, weekDates } from "../domain/dates";
import { firstName, formatHours } from "../domain/format";
import { LEAVE_TYPE_LABEL, leaveBalances, leaveWorkingDays } from "../domain/leave";
import { projectProgress } from "../domain/projects";
import { memberWeekAvailability, summariseCapacity } from "../domain/team";
import { leaveOnDate } from "../domain/timesheet";
import type { Database, ISODate, SessionUser, TimeEntry, WeeklyTimesheet } from "../domain/types";
import { formatSubmissionDeadline, submissionDeadline } from "../domain/workflow";
import {
  canDecideLeave,
  canReviewProjectPortion,
  hasRole,
  managedProjectIds,
  teamMemberIds,
} from "../auth/permissions";
import { toProjectRef } from "./employee";
import type {
  AvailabilityWeekView,
  LeaveReviewView,
  ManagerWorkspace,
  QueueItem,
  TimesheetReviewView,
} from "./views";

/** Review window after the weekly submission deadline (assumption). */
export const REVIEW_WINDOW_DAYS = 7;

function urgencyFor(dueDate: ISODate, today: ISODate, soonDays = 0): "overdue" | "due_today" | "upcoming" {
  if (dueDate < today) return "overdue";
  if (dueDate <= addDays(today, soonDays)) return "due_today";
  return "upcoming";
}

function weekEntries(db: Database, employeeId: string, weekStart: ISODate): TimeEntry[] {
  const end = addDays(weekStart, 6);
  return db.entries.filter((e) => e.employeeId === employeeId && e.date >= weekStart && e.date <= end);
}

/**
 * Manager workspace. Scope rules (enforced here, on the server):
 * - Projects: only projects this person manages.
 * - Timesheets: only project portions this person reviews; draft timesheets
 *   are never visible (they belong to the employee until submitted).
 * - Leave: team members' availability; leave *types* only for direct reports.
 */
export function buildManagerWorkspace(
  db: Database,
  user: SessionUser,
  context: { today: ISODate; weekStart: ISODate },
): ManagerWorkspace {
  const { today, weekStart } = context;
  const me = db.employees.find((e) => e.id === user.employeeId);
  if (!me || !hasRole(user, "project_manager")) throw new Error("Manager workspace requires a project manager");

  const projectIds = managedProjectIds(db, user);
  const projects = db.projects.filter((p) => projectIds.includes(p.id));
  const memberIds = teamMemberIds(db, user);
  const members = db.employees
    .filter((e) => memberIds.includes(e.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = (id: string) => db.employees.find((e) => e.id === id)?.name ?? "Unknown";

  /* ---------------- Timesheet reviews ---------------- */
  const reviewable = (t: WeeklyTimesheet) =>
    t.projectReviews.filter((r) => canReviewProjectPortion(db, user, t.employeeId, r.projectId));

  const timesheetReviews: TimesheetReviewView[] = db.timesheets
    .filter((t) => t.status === "submitted" && reviewable(t).some((r) => r.status === "pending"))
    .map((t) => {
      const mine = reviewable(t);
      const mineIds = new Set(mine.map((r) => r.projectId));
      const entries = weekEntries(db, t.employeeId, t.weekStart);
      const visible = entries.filter((e) => mineIds.has(e.projectId));
      const employee = db.employees.find((e) => e.id === t.employeeId)!;
      return {
        timesheetId: t.id,
        employeeName: employee.name,
        employeeTitle: employee.title,
        weekStart: t.weekStart,
        weekLabel: formatWeekRange(t.weekStart),
        submittedAt: t.submittedAt,
        employeeNote: t.employeeNote,
        status: t.status,
        projects: mine.map((r) => {
          const project = db.projects.find((p) => p.id === r.projectId)!;
          const items = visible.filter((e) => e.projectId === r.projectId).sort((a, b) => a.date.localeCompare(b.date));
          return {
            ...toProjectRef(project),
            reviewStatus: r.status,
            reviewNote: r.note,
            minutes: items.reduce((s, e) => s + e.minutes, 0),
            entries: items.map((e) => ({
              id: e.id,
              date: e.date,
              taskLabel: e.taskLabel,
              minutes: e.minutes,
              source: e.source,
              note: e.note,
            })),
          };
        }),
        perDay: weekDates(t.weekStart).map((date) => ({
          date,
          minutes: visible.filter((e) => e.date === date).reduce((s, e) => s + e.minutes, 0),
          onApprovedLeave: Boolean(leaveOnDate(db.leave, t.employeeId, date, ["approved"])),
        })),
        totalMinutes: visible.reduce((s, e) => s + e.minutes, 0),
        hasOtherProjects: entries.some((e) => !mineIds.has(e.projectId)),
        pendingForViewer: mine.some((r) => r.status === "pending"),
      };
    })
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));

  /* ---------------- Leave reviews ---------------- */
  const year = Number(today.slice(0, 4));
  const leaveReviews: LeaveReviewView[] = db.leave
    .filter((l) => l.status === "pending" && canDecideLeave(db, user, l.employeeId))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((l) => {
      const employee = db.employees.find((e) => e.id === l.employeeId)!;
      const balance = leaveBalances(employee, db.entitlements, db.leave, Number(l.startDate.slice(0, 4)) || year).find(
        (b) => b.type === l.type,
      )!;
      return {
        leaveId: l.id,
        employeeName: employee.name,
        employeeTitle: employee.title,
        typeLabel: LEAVE_TYPE_LABEL[l.type],
        startDate: l.startDate,
        endDate: l.endDate,
        dateLabel: formatDateRange(l.startDate, l.endDate),
        portion: l.portion,
        days: leaveWorkingDays(employee, l),
        reason: l.reason,
        requestedAt: l.requestedAt,
        available: balance.available + leaveWorkingDays(employee, l),
        balanceAfter: balance.available,
        overlapping: db.leave
          .filter(
            (o) =>
              o.id !== l.id &&
              o.employeeId !== l.employeeId &&
              memberIds.includes(o.employeeId) &&
              (o.status === "approved" || o.status === "pending") &&
              rangesOverlap(o.startDate, o.endDate, l.startDate, l.endDate),
          )
          .map((o) => ({
            name: nameOf(o.employeeId),
            dateLabel: formatDateRange(o.startDate, o.endDate),
            status: o.status as "approved" | "pending",
          })),
        allocatedHoursPerWeek: db.assignments
          .filter((a) => a.employeeId === l.employeeId && projectIds.includes(a.projectId))
          .reduce((s, a) => s + a.hoursPerWeek, 0),
      };
    });

  /* ---------------- Availability ---------------- */
  const weeks = [weekStart, addDays(weekStart, 7)];
  const availability: AvailabilityWeekView[] = weeks.map((ws) => {
    const rows = members.map((m) => {
      const week = memberWeekAvailability(m, ws, db.leave, db.assignments, projectIds, {
        revealLeaveType: canDecideLeave(db, user, m.id),
        includePending: true,
      });
      return {
        employeeId: m.id,
        name: m.name,
        title: m.title,
        employmentType: m.employmentType,
        days: week.days,
        scheduledMinutes: week.scheduledMinutes,
        availableMinutes: week.availableMinutes,
        inScopeAllocatedMinutes: week.inScopeAllocatedMinutes,
        conflict: week.conflict,
      };
    });
    const focus = ws === weekStart ? today : ws;
    return {
      weekStart: ws,
      label: ws === weekStart ? "This week" : "Next week",
      members: rows,
      summary: summariseCapacity(
        rows.map((r) => ({
          employeeId: r.employeeId,
          days: r.days,
          scheduledMinutes: r.scheduledMinutes,
          availableMinutes: r.availableMinutes,
          totalAllocatedMinutes: 0,
          inScopeAllocatedMinutes: r.inScopeAllocatedMinutes,
          conflict: r.conflict,
        })),
        focus,
      ),
    };
  });

  /* ---------------- Queue ---------------- */
  const reviewDue = (ws: ISODate) => addDays(submissionDeadline(ws, db.workflow).date, REVIEW_WINDOW_DAYS);
  const queue: QueueItem[] = [];
  for (const r of timesheetReviews) {
    const due = reviewDue(r.weekStart);
    queue.push({
      kind: "timesheet",
      id: `q-ts-${r.timesheetId}`,
      timesheetId: r.timesheetId,
      employeeName: r.employeeName,
      employeeTitle: r.employeeTitle,
      weekLabel: r.weekLabel,
      projectCodes: r.projects.filter((p) => p.reviewStatus === "pending").map((p) => p.code),
      minutes: r.totalMinutes,
      submittedAt: r.submittedAt ?? "",
      dueDate: due,
      urgency: urgencyFor(due, today),
    });
  }
  for (const l of leaveReviews) {
    queue.push({
      kind: "leave",
      id: `q-lv-${l.leaveId}`,
      leaveId: l.leaveId,
      employeeName: l.employeeName,
      employeeTitle: l.employeeTitle,
      typeLabel: l.typeLabel,
      dateLabel: l.dateLabel + (l.portion === "full" ? "" : l.portion === "am" ? " (morning)" : " (afternoon)"),
      days: l.days,
      startDate: l.startDate,
      requestedAt: l.requestedAt,
      urgency: urgencyFor(l.startDate, today, 5),
    });
  }
  const seenConflicts = new Set<string>();
  for (const week of availability) {
    for (const m of week.members) {
      if (!m.conflict || seenConflicts.has(m.employeeId)) continue;
      // Leave reducing capacity is only actionable for upcoming planning.
      if (m.conflict.kind === "leave_reduces_capacity" && week.weekStart === weekStart) continue;
      seenConflicts.add(m.employeeId);
      queue.push({
        kind: "conflict",
        id: `q-cf-${m.employeeId}-${week.weekStart}`,
        employeeName: m.name,
        employeeTitle: m.title,
        weekLabel: `${week.label} · ${formatWeekRange(week.weekStart)}`,
        conflictKind: m.conflict.kind,
        detail:
          m.conflict.kind === "over_allocated"
            ? `Allocated ${formatHours(m.conflict.allocatedMinutes)} across projects against ${formatHours(m.scheduledMinutes)} of scheduled hours.`
            : `Approved leave leaves ${formatHours(m.conflict.availableMinutes)} available against ${formatHours(m.conflict.allocatedMinutes)} allocated.`,
      });
    }
  }
  const previousWeek = addDays(weekStart, -7);
  const reminders = new Set(
    db.audit.filter((a) => a.action === "reminder.sent" && a.at.startsWith(today)).map((a) => a.subjectId),
  );
  for (const m of members) {
    const ts = db.timesheets.find((t) => t.employeeId === m.id && t.weekStart === previousWeek);
    const hasSchedule = m.workPattern.some((x) => x > 0);
    if (hasSchedule && (!ts || ts.status === "draft")) {
      queue.push({
        kind: "missing",
        id: `q-ms-${m.id}-${previousWeek}`,
        employeeId: m.id,
        employeeName: m.name,
        employeeTitle: m.title,
        weekStart: previousWeek,
        weekLabel: formatWeekRange(previousWeek),
        dueLabel: formatSubmissionDeadline(previousWeek, db.workflow),
        reminderSentToday: reminders.has(`${m.id}:${previousWeek}`),
      });
    }
  }
  const urgencyRank = { overdue: 0, due_today: 1, upcoming: 2 } as const;
  const kindRank = { timesheet: 0, leave: 1, missing: 2, conflict: 3 } as const;
  queue.sort((a, b) => {
    const ua = "urgency" in a ? urgencyRank[a.urgency] : 2;
    const ub = "urgency" in b ? urgencyRank[b.urgency] : 2;
    return ua - ub || kindRank[a.kind] - kindRank[b.kind];
  });

  /* ---------------- Projects & reports ---------------- */
  const reportableTimesheets = db.timesheets.filter((t) => t.status !== "draft");
  const reportableEntries = db.entries.filter(
    (e) =>
      projectIds.includes(e.projectId) &&
      reportableTimesheets.some(
        (t) => t.employeeId === e.employeeId && e.date >= t.weekStart && e.date <= addDays(t.weekStart, 6),
      ),
  );
  const projectViews = projects.map((p) => {
    const progress = projectProgress(p, reportableEntries, db.assignments);
    return {
      ...toProjectRef(p),
      client: p.client,
      ...progress,
      teamSize: new Set(db.assignments.filter((a) => a.projectId === p.id).map((a) => a.employeeId)).size,
    };
  });

  const reportRows = [...members, me]
    .filter((m) => db.assignments.some((a) => a.employeeId === m.id && projectIds.includes(a.projectId)))
    .map((m) => {
      const ts = db.timesheets.find((t) => t.employeeId === m.id && t.weekStart === previousWeek);
      const submitted = ts && ts.status !== "draft";
      const perProject: Record<string, number> = {};
      if (submitted) {
        for (const e of reportableEntries) {
          if (e.employeeId === m.id && e.date >= previousWeek && e.date <= addDays(previousWeek, 6)) {
            perProject[e.projectId] = (perProject[e.projectId] ?? 0) + e.minutes;
          }
        }
      }
      return {
        employeeId: m.id,
        name: m.name,
        perProject,
        total: Object.values(perProject).reduce((s, v) => s + v, 0),
        status: submitted ? ts!.status : ("not_submitted" as const),
      };
    });

  /* ---------------- Weekly hours on these projects (submitted only) ---------------- */
  const plannedPerWeek = db.assignments
    .filter((a) => projectIds.includes(a.projectId))
    .reduce((sum, a) => sum + a.hoursPerWeek * 60, 0);
  const trend = [4, 3, 2, 1, 0].map((weeksAgo) => {
    const week = addDays(previousWeek, -7 * weeksAgo);
    const loggedMinutes = reportableEntries
      .filter((e) => e.date >= week && e.date <= addDays(week, 6))
      .reduce((sum, e) => sum + e.minutes, 0);
    return { weekStart: week, label: formatDayMonth(week), loggedMinutes, expectedMinutes: plannedPerWeek };
  });

  const thisWeek = availability[0]!;
  const todayStates = thisWeek.members.map((m) => m.days.find((d) => d.date === today)?.state);

  return {
    viewer: { name: me.name, firstName: firstName(me.name), title: me.title, roles: [...user.roles], roleLabel: describeRoles(user.roles) },
    today,
    weekStart,
    managedProjects: projects.map(toProjectRef),
    kpis: {
      activeMembers: members.length,
      pendingTimesheetReviews: timesheetReviews.length,
      oldestSubmission: timesheetReviews[0]?.submittedAt ?? null,
      pendingLeaveReviews: leaveReviews.length,
      nextLeaveStart: leaveReviews[0]?.startDate ?? null,
      availableToday: todayStates.filter((s) => s === "available" || s === "pending_leave" || s === "partial_leave").length,
      onLeaveToday: todayStates.filter((s) => s === "leave" || s === "partial_leave").length,
      notScheduledToday: todayStates.filter((s) => s === "not_scheduled" || s === "weekend").length,
    },
    queue,
    timesheetReviews,
    leaveReviews,
    availability,
    projects: projectViews,
    report: { weekStart: previousWeek, weekLabel: formatWeekRange(previousWeek), rows: reportRows },
    recentDecisions: db.audit
      .filter((a) => a.actorEmployeeId === user.employeeId && /^(timesheet|leave)\.(approved|changes_requested|declined)$|^reminder\.sent$/.test(a.action))
      .slice(0, 8)
      .map((a) => ({ id: a.id, at: a.at, summary: a.summary, action: a.action })),
    trend,
    hrFinalReview: db.workflow.hrFinalReview,
  };
}
