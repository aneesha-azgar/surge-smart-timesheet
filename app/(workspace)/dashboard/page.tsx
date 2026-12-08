import type { Metadata } from "next";
import { hasRole } from "@/lib/auth/permissions";
import { getEmployeeWorkspace, getManagerWorkspace, getSessionUser } from "@/lib/server/dal/workspace";
import { getDepartmentWorkspace } from "@/lib/server/dal/department";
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
  return <EmployeeDashboard data={await getEmployeeWorkspace()} />;
}
