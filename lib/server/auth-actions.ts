"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import {
  DEMO_PASSWORD_PROVIDER,
  DEMO_PERSONA_PROVIDER,
  isAuthConfigured,
  isMicrosoftConfigured,
  MICROSOFT_PROVIDER,
} from "../auth/config";
import { isDemoPersona } from "../auth/demo-credentials";
import { isDemoModeEnabled, signInPath } from "../auth/demo-mode";

/**
 * Signing in and out. These are the only Server Actions that do not need a session.
 * On success they redirect (Next.js does that by throwing a special error), so they only
 * return a value when something went wrong.
 */

const AFTER_SIGN_IN = "/dashboard";

export interface SignInFailure {
  error: string;
}

export async function signInWithMicrosoftAction(): Promise<SignInFailure> {
  if (!isAuthConfigured() || !isMicrosoftConfigured()) {
    return { error: "Microsoft sign-in isn't set up yet. Please contact your administrator." };
  }
  try {
    return await signIn(MICROSOFT_PROVIDER, { redirectTo: AFTER_SIGN_IN });
  } catch (error) {
    if (error instanceof AuthError) return { error: "We couldn't reach Microsoft. Please try again." };
    throw error; // not a failure: this is the redirect to Microsoft
  }
}

export async function signInWithEmailAction(input: { email: unknown; password: unknown }): Promise<SignInFailure> {
  // The ONLY message for a failed email sign-in. It must never reveal whether the email exists.
  const failure = { error: "Incorrect email or password." };
  if (!isAuthConfigured() || !isDemoModeEnabled()) return failure;
  if (typeof input?.email !== "string" || typeof input?.password !== "string") return failure;

  try {
    return await signIn(DEMO_PASSWORD_PROVIDER, {
      email: input.email,
      password: input.password,
      redirectTo: AFTER_SIGN_IN,
    });
  } catch (error) {
    if (error instanceof AuthError) return failure;
    throw error; // not a failure: this is the redirect to the dashboard
  }
}

/** Demo only: sign in as one of the personas listed on /demo. */
export async function chooseDemoPersonaAction(formData: FormData): Promise<void> {
  if (!isDemoModeEnabled()) redirect("/login");
  if (!isAuthConfigured()) redirect("/login?error=Configuration");
  const accountId = formData.get("accountId");
  if (!isDemoPersona(accountId)) redirect("/demo");
  await signIn(DEMO_PERSONA_PROVIDER, { accountId, redirectTo: AFTER_SIGN_IN });
}

/** "Sign out" and "Switch demo persona": in demo mode both lead back to the persona picker. */
export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: signInPath() });
}
