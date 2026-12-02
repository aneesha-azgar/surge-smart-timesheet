import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getDatabase } from "../data/store";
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
  // Wait for a real request, so this is never decided while building the site.
  await connection();
  if (!isAuthConfigured()) return null;
  const session = await auth();
  return session?.accountId ?? null;
}

async function resolveSessionUser(): Promise<SessionUser | null> {
  return findSessionUser(getDatabase(), await readAccountId());
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  return resolveSessionUser();
}

/** For pages: redirects to sign-in when there is no session. */
export async function requireUser(): Promise<SessionUser> {
  const user = await resolveSessionUser();
  if (user) return user;
  // Signed in, but the account has since been removed: say so on the login page.
  if (await readAccountId()) redirect("/login?error=AccessDenied");
  redirect(signInPath());
}
