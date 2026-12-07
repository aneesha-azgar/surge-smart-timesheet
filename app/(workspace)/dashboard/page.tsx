import type { Metadata } from "next";
import { hasRole } from "@/lib/auth/permissions";
import { getEmployeeWorkspace, getManagerWorkspace, getSessionUser } from "@/lib/server/dal/workspace";
import { EmployeeDashboard } from "@/components/employee/EmployeeDashboard";
import { ManagerDashboard } from "@/components/manager/ManagerDashboard";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Role-aware home. The role comes from the server-side session; the manager
 * view model is only built after the permission check in the DAL.
 */
export default async function DashboardPage() {
  const user = await getSessionUser();
  if (hasRole(user, "project_manager")) {
    const workspace = await getManagerWorkspace();
    if (workspace) return <ManagerDashboard data={workspace} />;
  }
  return <EmployeeDashboard data={await getEmployeeWorkspace()} />;
}
