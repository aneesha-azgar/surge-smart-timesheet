import type { Metadata } from "next";
import { getManagerWorkspace } from "@/lib/server/dal";
import { AccessDenied } from "@/components/ui/access-denied";
import { ApprovalsPage } from "@/components/manager/manager-pages";

export const metadata: Metadata = { title: "Approvals" };

export default async function Page() {
  const data = await getManagerWorkspace();
  return data ? <ApprovalsPage data={data} /> : <AccessDenied area="Approvals" />;
}
