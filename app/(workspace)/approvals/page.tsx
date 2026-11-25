import type { Metadata } from "next";
import { getManagerWorkspace } from "@/lib/server/dal";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { ApprovalsPage } from "@/components/manager/ManagerPages";

export const metadata: Metadata = { title: "Approvals" };

export default async function Page() {
  const data = await getManagerWorkspace();
  return data ? <ApprovalsPage data={data} /> : <AccessDenied area="Approvals" />;
}
