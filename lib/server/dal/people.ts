import "server-only";

import { hasPermission } from "../../auth/permissions";
import { requireUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
import { buildPeopleDirectory, type PeopleDirectory } from "../../queries/people";

/** Feature 2. Returns null when the user may not list employees. */
export async function getPeopleDirectory(): Promise<PeopleDirectory | null> {
  const user = await requireUser();
  if (!hasPermission(user, "employee:list")) return null;
  return buildPeopleDirectory(getDatabase(), user);
}
