import { describeRoles } from "../domain/enums";
import { addDays, isoWeekNumber } from "../domain/dates";
import { firstName } from "../domain/format";
import type { Database, SessionUser } from "../domain/types";
import { canDecideLeave, canReviewProjectPortion, hasPermission } from "../auth/permissions";
import type { HeaderData } from "./views";

export function buildHeaderData(
  db: Database,
  user: SessionUser,
  context: { today: string; weekStart: string },
): HeaderData {
  const mine = db.notifications
    .filter((n) => n.employeeId === user.employeeId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const prefs = db.preferences.find((p) => p.employeeId === user.employeeId)?.enabledSources;
  const weekEnd = addDays(context.weekStart, 6);
  const suggestions = db.suggestions.filter(
    (s) =>
      s.employeeId === user.employeeId &&
      s.status === "pending" &&
      s.date >= context.weekStart &&
      s.date <= weekEnd &&
      (prefs ? prefs[s.source] : true),
  ).length;

  let approvals = 0;
  if (hasPermission(user, "timesheet:review")) {
    approvals += db.timesheets.filter(
      (t) =>
        t.status === "submitted" &&
        t.projectReviews.some(
          (r) => r.status === "pending" && canReviewProjectPortion(db, user, t.employeeId, r.projectId),
        ),
    ).length;
    approvals += db.leave.filter((l) => l.status === "pending" && canDecideLeave(db, user, l.employeeId)).length;
  }

  return {
    viewer: { name: user.name, firstName: firstName(user.name), title: user.title, roles: [...user.roles], roleLabel: describeRoles(user.roles) },
    isDemo: user.isDemo,
    today: context.today,
    weekStart: context.weekStart,
    weekNumber: isoWeekNumber(context.weekStart),
    unread: mine.filter((n) => !n.read).length,
    notifications: mine.slice(0, 8).map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      createdAt: n.createdAt,
      href: n.href,
      read: n.read,
    })),
    badges: { suggestions, approvals },
  };
}
