import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal";
import { LeavePage } from "@/components/employee/employee-pages";

export const metadata: Metadata = { title: "Leave" };

export default async function Page() {
  return <LeavePage data={await getEmployeeWorkspace()} />;
}
