import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "../data/store";
import { DEMO_PERSONA_ACCOUNT_IDS } from "../data/seed";
import type { SessionUser } from "../domain/types";
import { normaliseRoles } from "./permissions";

/**
 * ─── Authentication integration point ───────────────────────────────────
 *
 * The login page and identity provider (Microsoft Entra ID, per
 * .env.example) are owned by the login workstream. The dashboards only
 * depend on `getCurrentUser()` / `requireUser()` returning a `SessionUser`
 * resolved on the server.
 *
 * To integrate real sign-in, replace the body of `resolveSessionUser()` with
 * a lookup of the IdP session (for example Auth.js `auth()`), map the signed
 * in identity to a `UserAccount`, and set SURGE_DEMO_MODE to "false".
 *
 * Demo mode: a clearly labelled persona picker (/demo) stores a persona id
 * in an httpOnly cookie. The role is never taken from the cookie - it is
 * looked up from the server-side account record, and every Server Action
 * re-checks permissions. Demo mode is ON in development and OFF in
 * production unless SURGE_DEMO_MODE=true is set explicitly.
 * ─────────────────────────────────────────────────────────────────────────
 */

export const DEMO_PERSONA_COOKIE = "surge_demo_persona";

export function isDemoModeEnabled(): boolean {
  if (process.env.SURGE_DEMO_MODE === "false") return false;
  return process.env.SURGE_DEMO_MODE === "true" || process.env.NODE_ENV !== "production";
}

export function signInPath(): string {
  return isDemoModeEnabled() ? "/demo" : "/login";
}

export function isDemoPersona(accountId: string): boolean {
  return (DEMO_PERSONA_ACCOUNT_IDS as readonly string[]).includes(accountId);
}

async function resolveSessionUser(): Promise<SessionUser | null> {
  if (!isDemoModeEnabled()) {
    // Real authentication is not wired yet - fail closed.
    return null;
  }
  const accountId = (await cookies()).get(DEMO_PERSONA_COOKIE)?.value;
  if (!accountId || !isDemoPersona(accountId)) return null;

  const db = getDatabase();
  const account = db.accounts.find((a) => a.id === accountId);
  const employee = account && db.employees.find((e) => e.id === account.employeeId);
  if (!account || !employee) return null;

  return {
    accountId: account.id,
    employeeId: employee.id,
    name: employee.name,
    title: employee.title,
    roles: normaliseRoles(account.roles),
    isDemo: true,
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  return resolveSessionUser();
}

/** For pages: redirects to sign-in when there is no session. */
export async function requireUser(): Promise<SessionUser> {
  const user = await resolveSessionUser();
  if (!user) redirect(signInPath());
  return user;
}
