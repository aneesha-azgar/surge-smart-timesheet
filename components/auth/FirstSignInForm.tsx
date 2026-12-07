"use client"; // Runs in the browser: it uses state and a click handler.

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { signInWithMicrosoftAction } from "@/lib/server/auth-actions";
import { MicrosoftSignInButton } from "./MicrosoftSignInButton";
import { Alert } from "@/components/ui/Alert";

// Shown when the server can't be reached at all (for example, no internet connection).
const CONNECTION_ERROR = "Something went wrong. Please check your connection and try again.";

/**
 * The action on the first-time setup page: confirm your Microsoft 365 work account.
 * There is nothing to fill in. HR or an administrator has already created the account.
 * It uses the same Server Action as the Microsoft button on /login.
 */
export function FirstSignInForm() {
  const [error, setError] = useState<string | null>(null);
  // isBusy stays true until sign-in fails or Microsoft's page has loaded.
  const [isBusy, startTransition] = useTransition();

  function handleClick() {
    if (isBusy) return;
    // Hide the old error first, so screen readers announce it again if it comes back.
    setError(null);
    startTransition(async () => {
      try {
        // On success the server redirects to Microsoft, so this only returns on failure.
        const failure = await signInWithMicrosoftAction();
        setError(failure.error);
      } catch (failure) {
        unstable_rethrow(failure); // a redirect is how Next.js reports success: let it continue
        setError(CONNECTION_ERROR);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <MicrosoftSignInButton onClick={handleClick} loading={isBusy} disabled={isBusy} />
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
