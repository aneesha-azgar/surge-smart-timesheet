import type { Metadata } from "next";
import { getManagerWorkspace } from "@/lib/server/dal/workspace";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { TeamPage } from "@/components/manager/ManagerPages";

export const metadata: Metadata = { title: "Team availability" };

export default async function Page() {
  const data = await getManagerWorkspace();
  return data ? <TeamPage data={data} /> : <AccessDenied area="Team availability" />;
}
