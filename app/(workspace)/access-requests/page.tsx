import type { Metadata } from "next";
import { getAccessRequests } from "@/lib/server/dal/access";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { AccessRequestsPage } from "@/components/access/AccessRequestsPage";

export const metadata: Metadata = { title: "Access requests" };

export default async function Page() {
  const data = await getAccessRequests();
  return data ? (
    <AccessRequestsPage data={data} />
  ) : (
    <AccessDenied area="Access requests" audience="IT admins and project managers" />
  );
}
