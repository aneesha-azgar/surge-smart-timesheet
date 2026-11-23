import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal";
import { TimesheetPage } from "@/components/employee/employee-pages";

export const metadata: Metadata = { title: "Timesheet" };

export default async function Page() {
  return <TimesheetPage data={await getEmployeeWorkspace()} />;
}
