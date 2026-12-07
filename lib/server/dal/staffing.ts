import "server-only";

import { hasPermission } from "../../auth/permissions";
import { requireUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
import { buildStaffingOverview, type StaffingOverview } from "../../queries/staffing";

/** Features 3 and 4. Returns null for anyone who neither staffs projects nor manages one. */
export async function getStaffingOverview(): Promise<StaffingOverview | null> {
  const user = await requireUser();
  if (!hasPermission(user, "project:assign_members") && !hasPermission(user, "project:assign_role")) return null;
  return buildStaffingOverview(getDatabase(), user);
}
