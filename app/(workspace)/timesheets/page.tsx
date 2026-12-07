import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal/workspace";
import { TimesheetPage } from "@/components/employee/EmployeePages";

export const metadata: Metadata = { title: "Timesheet" };

export default async function Page() {
  return <TimesheetPage data={await getEmployeeWorkspace()} />;
}
