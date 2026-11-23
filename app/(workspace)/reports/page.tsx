import type { Metadata } from "next";
import { getManagerWorkspace } from "@/lib/server/dal";
import { AccessDenied } from "@/components/ui/access-denied";
import { ReportsPage } from "@/components/manager/manager-pages";

export const metadata: Metadata = { title: "Reports" };

export default async function Page() {
  const data = await getManagerWorkspace();
  return data ? <ReportsPage data={data} /> : <AccessDenied area="Reports" />;
}
