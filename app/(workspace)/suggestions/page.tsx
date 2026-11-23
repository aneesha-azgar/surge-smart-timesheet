import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal";
import { SuggestionsPage } from "@/components/employee/employee-pages";

export const metadata: Metadata = { title: "Suggested activities" };

export default async function Page() {
  return <SuggestionsPage data={await getEmployeeWorkspace()} />;
}
