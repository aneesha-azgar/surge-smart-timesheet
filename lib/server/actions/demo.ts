"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "../../domain/types";
import { DEMO_PERSONA_COOKIE, getCurrentUser, isDemoModeEnabled, isDemoPersona } from "../../auth/session";
import { resetDatabase } from "../../data/store";
import { SESSION_EXPIRED } from "./_shared";

/** Demo-only session controls. Real sign-in (feature 1) replaces these. */

export async function chooseDemoPersonaAction(formData: FormData): Promise<void> {
  if (!isDemoModeEnabled()) redirect("/login");
  const accountId = formData.get("accountId");
  if (typeof accountId !== "string" || !isDemoPersona(accountId)) redirect("/demo");
  (await cookies()).set(DEMO_PERSONA_COOKIE, accountId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/dashboard");
}

export async function signOutDemoAction(): Promise<void> {
  (await cookies()).delete(DEMO_PERSONA_COOKIE);
  redirect(isDemoModeEnabled() ? "/demo" : "/login");
}

export async function resetDemoDataAction(): Promise<ActionResult> {
  if (!isDemoModeEnabled()) return { ok: false, error: "Demo mode is not enabled." };
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  resetDatabase();
  refresh();
  return { ok: true, message: "Demo data reset to its starting state" };
}
