import { describeRoles } from "../domain/enums";
import { addDays, daysBetweenInclusive, formatDayMonth, isoWeekNumber, weekDates } from "../domain/dates";
import { dayAvailability } from "../domain/team";
import { firstName } from "../domain/format";
import { LEAVE_TYPE_LABEL, leaveBalances, leaveWorkingDays } from "../domain/leave";
import {
  entriesInWeek,
  findDuplicateEntry,
  groupEntriesByProject,
  summarisePendingSuggestions,
  summariseWeek,
} from "../domain/timesheet";
import type { Database, Employee, LeaveRecord, Project, SessionUser } from "../domain/types";
import { formatSubmissionDeadline, isTimesheetEditable, presentTimesheetStatus } from "../domain/workflow";
import { projectColleagueIds, projectReviewerId } from "../auth/permissions";
import type { EmployeeWorkspace, LeaveView, ProjectRef, SuggestionView } from "./views";

/**
 * Colleagues' availability for the employee calendar. Privacy-preserving:
 * only "available / away / not scheduled" - no leave types, no pending
 * requests, no allocations or hours.
 */
export function buildColleagueCalendar(
  db: Database,
  user: SessionUser,
  context: { today: string; weekStart: string },
): ColleagueCalendar {
  const ids = new Set([user.employeeId, ...projectColleagueIds(db, user.employeeId)]);
  const people = db.employees.filter((e) => ids.has(e.id)).sort((a, b) => a.name.localeCompare(b.name));
  return {
    today: context.today,
    weeks: [context.weekStart, addDays(context.weekStart, 7)].map((ws, i) => ({
      weekStart: ws,
      label: i === 0 ? "This week" : "Next week",
      people: people.map((p) => ({
        name: p.id === user.employeeId ? `${p.name} (you)` : p.name,
        title: p.title,
        days: weekDates(ws)
          .slice(0, 5)
          .map((d) => {
            const a = dayAvailability(p, d, db.leave, { revealLeaveType: false, includePending: false });
            return { date: d, state: a.state === "partial_leave" ? ("partial" as const) : a.state === "leave" ? ("away" as const) : a.state === "available" ? ("available" as const) : ("off" as const) };
          }),
      })),
    })),
  };
}

export interface ColleagueCalendar {
  today: string;
  weeks: {
    weekStart: string;
    label: string;
    people: { name: string; title: string; days: { date: string; state: "available" | "partial" | "away" | "off" }[] }[];
  }[];
}

export function toProjectRef(p: Project): ProjectRef {
  return { id: p.id, code: p.code, name: p.name, colour: p.colour };
}

export function toLeaveView(db: Database, employee: Employee, l: LeaveRecord): LeaveView {
  return {
    id: l.id,
    type: l.type,
    typeLabel: LEAVE_TYPE_LABEL[l.type],
    startDate: l.startDate,
    endDate: l.endDate,
    portion: l.portion,
    days: leaveWorkingDays(employee, l),
    status: l.status,
    reason: l.reason,
    requestedAt: l.requestedAt,
    decidedByName: l.decidedBy ? (db.employees.find((e) => e.id === l.decidedBy)?.name ?? null) : null,
    decisionNote: l.decisionNote,
  };
}

/**
 * Personal workspace for the signed-in person. Every record is filtered to
 * `user.employeeId` - an employee can never receive another person's data.
 */
export function buildEmployeeWorkspace(
  db: Database,
  user: SessionUser,
  context: { today: string; weekStart: string },
): EmployeeWorkspace {
  const employee = db.employees.find((e) => e.id === user.employeeId);
  if (!employee) throw new Error("Employee record missing for session");
  const { today, weekStart } = context;

  const allocations = db.assignments.filter((a) => a.employeeId === employee.id);
  const projectIds = new Set(allocations.map((a) => a.projectId));
  const weekEntries = entriesInWeek(db.entries, employee.id, weekStart);
  for (const e of weekEntries) projectIds.add(e.projectId);
  const projects = db.projects.filter((p) => projectIds.has(p.id));
  const projectMap = new Map(projects.map((p) => [p.id, toProjectRef(p)]));
  const projectOrder = projects.map((p) => p.id);

  const myLeave = db.leave.filter((l) => l.employeeId === employee.id);
  const timesheet = db.timesheets.find((t) => t.employeeId === employee.id && t.weekStart === weekStart);
  const prefs = db.preferences.find((p) => p.employeeId === employee.id)?.enabledSources ?? {
    outlook: true,
    jira: true,
    github: true,
  };

  const weekEnd = addDays(weekStart, 6);
  const allMySuggestions = db.suggestions.filter(
    (s) => s.employeeId === employee.id && s.date >= weekStart && s.date <= weekEnd,
  );
  const visibleSuggestions = allMySuggestions.filter((s) => prefs[s.source]);
  const suggestions: SuggestionView[] = visibleSuggestions
    .map((s) => {
      const covered = s.status === "pending" || s.status === "duplicate" ? findDuplicateEntry(s, weekEntries) : undefined;
      const resulting = s.resultingEntryId ? weekEntries.find((e) => e.id === s.resultingEntryId) : undefined;
      return {
        id: s.id,
        source: s.source,
        sourceRef: s.sourceRef,
        title: s.title,
        date: s.date,
        start: s.start,
        end: s.end,
        project: s.projectId ? (projectMap.get(s.projectId) ?? null) : null,
        taskLabel: s.taskLabel,
        suggestedMinutes: s.suggestedMinutes,
        durationBasis: s.durationBasis,
        confidence: s.confidence,
        reason: s.reason,
        signals: s.signals,
        status: s.status,
        rejectionReason: s.rejectionReason,
        coveredBy: covered
          ? { entryId: covered.id, taskLabel: covered.taskLabel, minutes: covered.minutes, date: covered.date }
          : null,
        resultingMinutes: resulting?.minutes ?? null,
      };
    })
    .sort((a, b) => (a.date === b.date ? (a.start ?? "99").localeCompare(b.start ?? "99") : a.date.localeCompare(b.date)));

  const year = Number(today.slice(0, 4));
  const views = myLeave.map((l) => toLeaveView(db, employee, l));
  const approverName = employee.managerId ? (db.employees.find((e) => e.id === employee.managerId)?.name ?? null) : null;

  // Privacy-preserving clash hints: per-date counts of colleagues away.
  const colleagues = new Set(projectColleagueIds(db, employee.id));
  const horizon = addDays(today, 120);
  const teamAwayDates: Record<string, number> = {};
  const awayPeople = new Map<string, Set<string>>();
  for (const l of db.leave) {
    if (!colleagues.has(l.employeeId) || (l.status !== "approved" && l.status !== "pending")) continue;
    if (l.endDate < today || l.startDate > horizon) continue;
    for (const d of daysBetweenInclusive(l.startDate < today ? today : l.startDate, l.endDate > horizon ? horizon : l.endDate)) {
      if (!awayPeople.has(d)) awayPeople.set(d, new Set());
      awayPeople.get(d)!.add(l.employeeId);
    }
  }
  for (const [d, people] of awayPeople) teamAwayDates[d] = people.size;

  return {
    viewer: { name: employee.name, firstName: firstName(employee.name), title: employee.title, roles: [...user.roles], roleLabel: describeRoles(user.roles) },
    today,
    weekStart,
    weekNumber: isoWeekNumber(weekStart),
    deadlineLabel: formatSubmissionDeadline(weekStart, db.workflow),
    timesheet: {
      id: timesheet?.id ?? `ts-${employee.id.replace(/^emp-/, "")}-${weekStart}`,
      status: timesheet?.status ?? "draft",
      presentation: presentTimesheetStatus(timesheet, db.workflow, weekStart),
      editable: isTimesheetEditable(timesheet?.status),
      submittedAt: timesheet?.submittedAt ?? null,
      employeeNote: timesheet?.employeeNote ?? "",
      reviews: (timesheet?.projectReviews ?? []).map((r) => ({
        projectId: r.projectId,
        projectName: projectMap.get(r.projectId)?.name ?? r.projectId,
        status: r.status,
        note: r.note,
        reviewerName: r.reviewerId ? (db.employees.find((e) => e.id === r.reviewerId)?.name ?? null) : null,
      })),
    },
    summary: summariseWeek(employee, weekStart, weekEntries, myLeave),
    rows: groupEntriesByProject(weekStart, weekEntries, projectOrder),
    entries: weekEntries.map((e) => ({
      id: e.id,
      date: e.date,
      projectId: e.projectId,
      taskLabel: e.taskLabel,
      minutes: e.minutes,
      note: e.note,
      origin: e.origin,
      source: e.source,
    })),
    projects: projects.map(toProjectRef),
    reviewers: projects.map((p) => {
      const reviewerId = projectReviewerId(db, employee.id, p.id);
      return {
        projectId: p.id,
        reviewerName: reviewerId ? (db.employees.find((e) => e.id === reviewerId)?.name ?? null) : null,
      };
    }),
    allocations: allocations.map((a) => ({ projectId: a.projectId, hoursPerWeek: a.hoursPerWeek })),
    suggestions,
    hiddenSourceCount: allMySuggestions.filter((s) => s.status === "pending" && !prefs[s.source]).length,
    pending: summarisePendingSuggestions(visibleSuggestions),
    leave: {
      year,
      balances: leaveBalances(employee, db.entitlements, db.leave, year),
      upcoming: views
        .filter((l) => l.status === "approved" && l.endDate >= today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
      pending: views.filter((l) => l.status === "pending").sort((a, b) => a.startDate.localeCompare(b.startDate)),
      history: views
        .filter((l) => !(l.status === "approved" && l.endDate >= today) && l.status !== "pending")
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
      approverName,
      teamAwayDates,
    },
    enabledSources: { ...prefs },
    trend: [4, 3, 2, 1, 0].map((weeksAgo) => {
      const week = addDays(weekStart, -7 * weeksAgo);
      const weekly = summariseWeek(employee, week, entriesInWeek(db.entries, employee.id, week), myLeave);
      return { weekStart: week, label: formatDayMonth(week), loggedMinutes: weekly.recordedMinutes, expectedMinutes: weekly.expectedMinutes };
    }),
  };
}
