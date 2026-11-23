import type { Metadata } from "next";
import { getEmployeeWorkspace } from "@/lib/server/dal";
import { ProjectsPage } from "@/components/employee/employee-pages";

export const metadata: Metadata = { title: "Projects" };

export default async function Page() {
  return <ProjectsPage data={await getEmployeeWorkspace()} />;
}
