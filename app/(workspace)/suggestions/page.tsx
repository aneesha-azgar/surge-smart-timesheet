import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal/workspace";
import { SuggestionsPage } from "@/components/employee/EmployeePages";

export const metadata: Metadata = { title: "Suggested activities" };

export default async function Page() {
  return <SuggestionsPage data={await getEmployeeWorkspace()} />;
}
