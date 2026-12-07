"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "../../domain/types";
import { isDemoModeEnabled } from "../../auth/demo-mode";
import { getCurrentUser } from "../../auth/session";
import { resetDatabase } from "../../data/store";
import { SESSION_EXPIRED } from "./_shared";

/**
 * Demo-only data controls. Choosing a persona and signing out go through
 * Auth.js in lib/server/auth-actions.ts.
 */

export async function resetDemoDataAction(): Promise<ActionResult> {
  if (!isDemoModeEnabled()) return { ok: false, error: "Demo mode is not enabled." };
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  resetDatabase();
  refresh();
  return { ok: true, message: "Demo data reset to its starting state" };
}
