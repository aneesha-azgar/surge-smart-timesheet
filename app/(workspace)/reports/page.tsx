import type { Metadata } from "next";
import { getManagerWorkspace } from "@/lib/server/dal/workspace";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { ReportsPage } from "@/components/manager/ManagerPages";

export const metadata: Metadata = { title: "Reports" };

export default async function Page() {
  const data = await getManagerWorkspace();
  return data ? <ReportsPage data={data} /> : <AccessDenied area="Reports" />;
}
