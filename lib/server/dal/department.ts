import "server-only";

import { getCurrentWeekStart, getToday } from "../../domain/clock";
import { hasPermission } from "../../auth/permissions";
import { requireUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
import { buildDepartmentWorkspace, type DepartmentWorkspace } from "../../queries/department";

/** Department head dashboard. Returns null for anyone who does not head a department. */
export async function getDepartmentWorkspace(): Promise<DepartmentWorkspace | null> {
  const user = await requireUser();
  if (!hasPermission(user, "timesheet:approve")) return null;
  return buildDepartmentWorkspace(getDatabase(), user, { today: getToday(), weekStart: getCurrentWeekStart() });
}
