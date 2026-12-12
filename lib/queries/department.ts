import { describeRoles } from "../domain/enums";
import { addDays, formatDayMonth, formatWeekRange } from "../domain/dates";
import { firstName } from "../domain/format";
import { projectProgress } from "../domain/projects";
import { leaveOnDate } from "../domain/timesheet";
import type { Database, ISODate, SessionUser, TimeEntry, TimesheetStatus } from "../domain/types";
import { presentTimesheetStatus, type StatusPresentation } from "../domain/workflow";
import { departmentEmployeeIds, departmentProjectIds, hasPermission, headedDepartmentIds } from "../auth/permissions";
import { toProjectRef } from "./employee";
import type { ProjectProgressView, ProjectRef, ViewerSummary } from "./views";

/**
 * Department head dashboard (the home page for the department_head role).
 *
 * Scope rules, enforced here on the server:
 * - People: employees of the departments this person heads (not the head).
 * - Projects: projects those departments own.
 * - Timesheets: status for everyone; hours only once a timesheet is
 *   submitted. Drafts belong to the employee until they submit.
 * - Leave: who is away, never the leave type (the head does not decide leave).
 */

export interface DepartmentTimesheetRow {
  employeeId: string;
  name: string;
  title: string;
  departmentName: string;
  /** "not_started" when the employee has no timesheet for the week yet. */
  statusCode: TimesheetStatus | "not_started";
  status: StatusPresentation;
  /** Recorded minutes, or null while the timesheet is a draft or missing. */
  recordedMinutes: number | null;
  expectedMinutes: number;
  /** Project reviews still open, with who they are waiting on. */
  waitingOn: { project: ProjectRef; reviewerName: string }[];
}

export interface DepartmentStaffingRow extends ProjectRef {
  managerName: string;
  memberCount: number;
  plannedHoursPerWeek: number;
  /** Members whose project role the project manager has not set yet (feature 4). */
  rolesNotSet: number;
}

export interface DepartmentWorkspace {
  viewer: ViewerSummary;
  today: ISODate;
  departments: { id: string; name: string; memberCount: number }[];
  /** The week whose timesheets are being reviewed: the last completed week. */
  reviewWeek: { weekStart: ISODate; weekLabel: string };
  kpis: {
    people: number;
    submitted: number;
    awaitingProjectReview: number;
    approved: number;
    awayToday: number;
    notOnAProject: number;
    /** Submitted timesheets for the week before the review week, for the "vs last week" note. */
    submittedLastWeek: number;
    /** Hours from submitted timesheets in the review week (drafts stay private). */
    loggedMinutes: number;
    /** What everyone's work pattern expects in a week. */
    expectedMinutes: number;
    /** Things the head should act on: drafts or missing timesheets, plus people not on a project. */
    needsAction: number;
  };
  /** The last five weeks, oldest first, for the logged-vs-planned chart. */
  trend: { weekStart: ISODate; label: string; loggedMinutes: number; expectedMinutes: number }[];
  timesheets: DepartmentTimesheetRow[];
  away: { employeeId: string; name: string; state: "away" | "requested" }[];
  /** Feature 3: people in the department with no project assignment. */
  unassigned: { employeeId: string; name: string; title: string }[];
  staffing: DepartmentStaffingRow[];
  projects: ProjectProgressView[];
}

function inWeek(e: TimeEntry, employeeId: string, weekStart: ISODate) {
  return e.employeeId === employeeId && e.date >= weekStart && e.date <= addDays(weekStart, 6);
}

export function buildDepartmentWorkspace(
  db: Database,
  user: SessionUser,
  context: { today: ISODate; weekStart: ISODate },
): DepartmentWorkspace {
  const { today, weekStart } = context;
  if (!hasPermission(user, "timesheet:approve")) throw new Error("Department workspace requires a department head");

  const reviewWeek = addDays(weekStart, -7);
  const departmentIds = headedDepartmentIds(db, user);
  const memberIds = new Set(departmentEmployeeIds(db, user));
  const members = db.employees
    .filter((e) => memberIds.has(e.id) && e.status === "active")
    .sort((a, b) => a.name.localeCompare(b.name));
  const projectIds = new Set(departmentProjectIds(db, user));
  const projects = db.projects.filter((p) => projectIds.has(p.id)).sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = (id: string | null) => db.employees.find((e) => e.id === id)?.name ?? "Not assigned";
  const departmentName = (id: string) => db.departments.find((d) => d.id === id)?.name ?? "Unknown";

  /* ---------------- Timesheets for the review week ---------------- */
  const timesheets: DepartmentTimesheetRow[] = members.map((m) => {
    const ts = db.timesheets.find((t) => t.employeeId === m.id && t.weekStart === reviewWeek);
    const submitted = Boolean(ts && ts.status !== "draft");
    const pending = (ts?.projectReviews ?? []).filter((r) => r.status === "pending");
    return {
      employeeId: m.id,
      name: m.name,
      title: m.title,
      departmentName: departmentName(m.departmentId),
      statusCode: ts?.status ?? "not_started",
      status: presentTimesheetStatus(ts, db.workflow, reviewWeek),
      recordedMinutes: submitted
        ? db.entries.filter((e) => inWeek(e, m.id, reviewWeek)).reduce((sum, e) => sum + e.minutes, 0)
        : null,
      expectedMinutes: m.workPattern.reduce((sum, minutes) => sum + minutes, 0),
      waitingOn: ts?.status === "submitted"
        ? pending.map((r) => {
            const project = db.projects.find((p) => p.id === r.projectId)!;
            return { project: toProjectRef(project), reviewerName: nameOf(project.managerId) };
          })
        : [],
    };
  });

  /* ---------------- Who is away today (no leave types) ---------------- */
  const away: DepartmentWorkspace["away"] = members.flatMap((m): DepartmentWorkspace["away"] => {
    if (leaveOnDate(db.leave, m.id, today, ["approved"])) return [{ employeeId: m.id, name: m.name, state: "away" }];
    if (leaveOnDate(db.leave, m.id, today, ["pending"])) return [{ employeeId: m.id, name: m.name, state: "requested" }];
    return [];
  });

  /* ---------------- Staffing (feature 3) ---------------- */
  const assignedIds = new Set(db.assignments.map((a) => a.employeeId));
  const unassigned = members
    .filter((m) => !assignedIds.has(m.id))
    .map((m) => ({ employeeId: m.id, name: m.name, title: m.title }));

  const staffing: DepartmentStaffingRow[] = projects.map((p) => {
    const assignments = db.assignments.filter((a) => a.projectId === p.id);
    return {
      ...toProjectRef(p),
      managerName: nameOf(p.managerId),
      memberCount: assignments.length,
      plannedHoursPerWeek: assignments.reduce((sum, a) => sum + a.hoursPerWeek, 0),
      rolesNotSet: assignments.filter((a) => a.projectRole === null && a.employeeId !== p.managerId).length,
    };
  });

  /* ---------------- Project progress (submitted hours only) ---------------- */
  const reportable = db.timesheets.filter((t) => t.status !== "draft");
  const reportableEntries = db.entries.filter(
    (e) => projectIds.has(e.projectId) && reportable.some((t) => inWeek(e, t.employeeId, t.weekStart)),
  );
  const projectViews: ProjectProgressView[] = projects.map((p) => ({
    ...toProjectRef(p),
    client: p.client,
    ...projectProgress(p, reportableEntries, db.assignments),
    teamSize: new Set(db.assignments.filter((a) => a.projectId === p.id).map((a) => a.employeeId)).size,
  }));

    /* ---------------- Weekly totals (submitted hours only) ---------------- */
  const timesheetFor = (employeeId: string, week: ISODate) =>
    db.timesheets.find((t) => t.employeeId === employeeId && t.weekStart === week);
  const isSubmitted = (employeeId: string, week: ISODate) => {
    const ts = timesheetFor(employeeId, week);
    return Boolean(ts && ts.status !== "draft");
  };
  const loggedInWeek = (week: ISODate) =>
    members
      .filter((m) => isSubmitted(m.id, week))
      .reduce(
        (sum, m) => sum + db.entries.filter((e) => inWeek(e, m.id, week)).reduce((s, e) => s + e.minutes, 0),
        0,
      );
  const expectedPerWeek = timesheets.reduce((sum, t) => sum + t.expectedMinutes, 0);
  const trend: DepartmentWorkspace["trend"] = [4, 3, 2, 1, 0].map((weeksAgo) => {
    const week = addDays(reviewWeek, -7 * weeksAgo);
    return { weekStart: week, label: formatDayMonth(week), loggedMinutes: loggedInWeek(week), expectedMinutes: expectedPerWeek };
  });
  const lastWeek = addDays(reviewWeek, -7);
  const me = db.employees.find((e) => e.id === user.employeeId);
  const count = (...codes: DepartmentTimesheetRow["statusCode"][]) =>
    timesheets.filter((t) => codes.includes(t.statusCode)).length;

  return {
    viewer: {
      name: user.name,
      firstName: firstName(user.name),
      title: me?.title ?? user.title,
      roles: [...user.roles],
      roleLabel: describeRoles(user.roles),
    },
    today,
    departments: departmentIds.map((id) => ({
      id,
      name: departmentName(id),
      memberCount: members.filter((m) => m.departmentId === id).length,
    })),
    reviewWeek: { weekStart: reviewWeek, weekLabel: formatWeekRange(reviewWeek) },
    kpis: {
      people: members.length,
      submitted: count("submitted", "changes_requested", "approved"),
      awaitingProjectReview: count("submitted"),
      approved: count("approved"),
      awayToday: away.length,
      notOnAProject: unassigned.length,
      submittedLastWeek: members.filter((m) => isSubmitted(m.id, lastWeek)).length,
      loggedMinutes: loggedInWeek(reviewWeek),
      expectedMinutes: expectedPerWeek,
      needsAction: count("draft", "not_started") + unassigned.length,
    },
    trend,
    timesheets,
    away,
    unassigned,
    staffing,
    projects: projectViews,
  };
}
