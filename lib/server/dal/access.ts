import "server-only";

import { hasPermission } from "../../auth/permissions";
import { requireUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
import { buildAccessRequestList, type AccessRequestList } from "../../queries/access";

/** Features 5 and 6. Returns null for anyone who neither requests nor decides access. */
export async function getAccessRequests(): Promise<AccessRequestList | null> {
  const user = await requireUser();
  if (!hasPermission(user, "connector:list") && !hasPermission(user, "connector:request")) return null;
  return buildAccessRequestList(getDatabase(), user);
}
