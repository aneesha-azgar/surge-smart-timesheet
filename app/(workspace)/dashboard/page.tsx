import type { Metadata } from "next";
import { getEmployeeWorkspace, getManagerWorkspace, getSessionUser } from "@/lib/server/dal";
import { EmployeeDashboard } from "@/components/employee/employee-dashboard";
import { ManagerDashboard } from "@/components/manager/manager-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Role-aware home. The role comes from the server-side session; the manager
 * view model is only built after the permission check in the DAL.
 */
export default async function DashboardPage() {
  const user = await getSessionUser();
  if (user.role === "project_manager") {
    const workspace = await getManagerWorkspace();
    if (workspace) return <ManagerDashboard data={workspace} />;
  }
  return <EmployeeDashboard data={await getEmployeeWorkspace()} />;
}
