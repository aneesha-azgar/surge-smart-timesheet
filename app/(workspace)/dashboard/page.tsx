import type { Metadata } from "next";
import { hasRole } from "@/lib/auth/permissions";
import { getEmployeeWorkspace, getManagerWorkspace, getSessionUser } from "@/lib/server/dal/workspace";
import { getDepartmentWorkspace } from "@/lib/server/dal/department";
import { getPeopleDirectory } from "@/lib/server/dal/people";
import { getAccessRequests } from "@/lib/server/dal/access";
import { HrDashboard } from "@/components/people/HrDashboard";
import { ItDashboard } from "@/components/access/ItDashboard";
import { DepartmentDashboard } from "@/components/department/DepartmentDashboard";
import { EmployeeDashboard } from "@/components/employee/EmployeeDashboard";
import { ManagerDashboard } from "@/components/manager/ManagerDashboard";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Role-aware home. The role comes from the server-side session; each
 * workspace view model is only built after the permission check in the DAL.
 * Someone who is both a project manager and a department head keeps the
 * project manager home for now (open decision).
 */
export default async function DashboardPage() {
  const user = await getSessionUser();
  if (hasRole(user, "project_manager")) {
    const workspace = await getManagerWorkspace();
    if (workspace) return <ManagerDashboard data={workspace} />;
  }
  if (hasRole(user, "department_head")) {
    const workspace = await getDepartmentWorkspace();
    if (workspace) return <DepartmentDashboard data={workspace} />;
  }
  if (hasRole(user, "hr")) {
    const people = await getPeopleDirectory();
    if (people) return <HrDashboard people={people} me={await getEmployeeWorkspace()} />;
  }
  if (hasRole(user, "it_admin")) {
    const access = await getAccessRequests();
    if (access) return <ItDashboard access={access} me={await getEmployeeWorkspace()} />;
  }

  return <EmployeeDashboard data={await getEmployeeWorkspace()} />;
}
