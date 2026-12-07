import type { Metadata } from "next";
import { getStaffingOverview } from "@/lib/server/dal/staffing";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { StaffingPage } from "@/components/projects/StaffingPage";

export const metadata: Metadata = { title: "Staffing" };

export default async function Page() {
  const data = await getStaffingOverview();
  return data ? (
    <StaffingPage data={data} />
  ) : (
    <AccessDenied area="Staffing" audience="department heads and project managers" />
  );
}
