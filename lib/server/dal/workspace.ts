import "server-only";

import { getCurrentWeekStart, getToday } from "../../domain/clock";
import { hasPermission } from "../../auth/permissions";
import { requireUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
import { buildColleagueCalendar, buildEmployeeWorkspace, type ColleagueCalendar } from "../../queries/employee";
import { buildHeaderData } from "../../queries/header";
import { buildManagerWorkspace } from "../../queries/manager";
import type { EmployeeWorkspace, HeaderData, ManagerWorkspace } from "../../queries/views";
import type { SessionUser, WorkflowConfig } from "../../domain/types";

/**
 * Data Access Layer: the only path from Server Components to data.
 * Each function authenticates first, then returns a role-scoped view model.
 */

function context() {
  return { today: getToday(), weekStart: getCurrentWeekStart() };
}

export async function getSessionUser(): Promise<SessionUser> {
  return requireUser();
}

export async function getHeader(): Promise<HeaderData> {
  const user = await requireUser();
  return buildHeaderData(getDatabase(), user, context());
}

export async function getEmployeeWorkspace(): Promise<EmployeeWorkspace> {
  const user = await requireUser();
  return buildEmployeeWorkspace(getDatabase(), user, context());
}

export async function getWorkflowConfig(): Promise<WorkflowConfig> {
  await requireUser();
  return { ...getDatabase().workflow };
}

export async function getColleagueCalendar(): Promise<ColleagueCalendar> {
  const user = await requireUser();
  return buildColleagueCalendar(getDatabase(), user, context());
}

/** Project manager workspace. Returns null for anyone who does not review timesheets. */
export async function getManagerWorkspace(): Promise<ManagerWorkspace | null> {
  const user = await requireUser();
  if (!hasPermission(user, "timesheet:review")) return null;
  return buildManagerWorkspace(getDatabase(), user, context());
}
