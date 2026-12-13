import "server-only";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ensureDatabaseLoaded, getDatabase } from "../data/store";
import type { SessionUser } from "../domain/types";
import { isAuthConfigured } from "./config";
import { signInPath } from "./demo-mode";
import { findSessionUser } from "./identity";

/**
 * ─── Session boundary ───────────────────────────────────────────────────
 *
 * Auth.js (auth.ts) is the only source of the session, whether the person
 * used Microsoft, the demo email form or the demo persona picker. Its cookie
 * holds an accountId; the name and role are looked up from the server-side
 * account record each time, so a role is never trusted from the token or the
 * browser. Everything else depends only on `getCurrentUser()` and
 * `requireUser()`.
 *
 * Fails closed: without AUTH_SECRET in production everyone is signed out.
 * ─────────────────────────────────────────────────────────────────────────
 */

/** The account id in the Auth.js session, or null when signed out. */
async function readAccountId(): Promise<string | null> {
  if (!isAuthConfigured()) return null;
  const session = await auth();
  return session?.accountId ?? null;
}

/**
 * The same, for pages. "use cache: private" lets Next.js keep page navigation instant.
 * It remembers only which account a cookie belongs to, is never shared between people and,
 * in production, is not stored on the server between requests.
 */
async function readAccountIdForPage(): Promise<string | null> {
  "use cache: private";
  return readAccountId();
}

/** Looks up the account record. This part is never cached, so role changes apply at once. */
function resolveSessionUser(accountId: string | null): SessionUser | null {
  return findSessionUser(getDatabase(), accountId);
}

/** For Server Actions: always checks the session again. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const accountId = await readAccountId();
  await ensureDatabaseLoaded();
  return resolveSessionUser(accountId);
}

/** For pages: redirects to sign-in when there is no session. */
export async function requireUser(): Promise<SessionUser> {
  const accountId = await readAccountIdForPage();
  if (!accountId) redirect(signInPath());
  await ensureDatabaseLoaded();
  const user = resolveSessionUser(accountId);
  // Signed in, but the account has since been removed: say so on the login page.
  if (!user) redirect("/login?error=AccessDenied");
  return user;
}
