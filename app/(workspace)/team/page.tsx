import type { Metadata } from "next";
import { getManagerWorkspace } from "@/lib/server/dal";
import { AccessDenied } from "@/components/ui/access-denied";
import { TeamPage } from "@/components/manager/manager-pages";

export const metadata: Metadata = { title: "Team availability" };

export default async function Page() {
  const data = await getManagerWorkspace();
  return data ? <TeamPage data={data} /> : <AccessDenied area="Team availability" />;
}
