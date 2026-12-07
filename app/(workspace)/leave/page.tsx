import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal/workspace";
import { LeavePage } from "@/components/employee/EmployeePages";

export const metadata: Metadata = { title: "Leave" };

export default async function Page() {
  return <LeavePage data={await getEmployeeWorkspace()} />;
}
