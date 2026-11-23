"use client"; // Runs in the browser: it uses state, events and timers.

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { MicrosoftSignInButton } from "./MicrosoftSignInButton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";

/* ------------------------------------------------------------------------
   Settings and helpers
   ------------------------------------------------------------------------ */

// The ONLY message we show when email sign-in fails.
// It must never reveal whether the email address exists.
const GENERIC_LOGIN_ERROR = "Incorrect email or password.";

// Simple "something@something.something" check. The server will validate again later.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// How long the fake "submitting" state lasts.
const SIMULATED_DELAY_MS = 1000;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type Credentials = { email: string; password: string };
type FieldErrors = { email?: string; password?: string };
// Which sign-in is running right now (null = nothing is running).
type PendingAction = "microsoft" | "email" | null;

/** Client-side checks. Returns an error message for each field that is wrong. */
function validate({ email, password }: Credentials): FieldErrors {
  const errors: FieldErrors = {};

  if (!email) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address, like name@company.com.";
  }

  if (!password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

/* ------------------------------------------------------------------------
   Placeholder sign-in handlers (no real authentication yet)
   ------------------------------------------------------------------------ */

async function signInWithMicrosoft(): Promise<void> {
  // TODO: connect Auth.js — call signIn("microsoft-entra-id") here.
  // Auth.js will redirect the user to Microsoft and back, so nothing else is needed.
  await wait(SIMULATED_DELAY_MS);
}

async function signInWithEmail(credentials: Credentials): Promise<{ ok: boolean }> {
  // TODO: connect Auth.js — call signIn("credentials", { ...credentials, redirect: false })
  // and return { ok: true } on success (then redirect to the dashboard).
  // Only accounts created by an admin can sign in this way. There is no public sign-up.
  void credentials; // not used until Auth.js is connected
  await wait(SIMULATED_DELAY_MS);

  // No real accounts exist yet, so every attempt "fails".
  // This lets us preview the generic error message.
  return { ok: false };
}

/* ------------------------------------------------------------------------
   Component
   ------------------------------------------------------------------------ */

/**
 * Everything interactive on the login card:
 * the Microsoft button, the "or" divider, and the email + password form.
 */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);

  // Used to move the cursor to the first field with an error.
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const isBusy = pending !== null;

  async function handleMicrosoftClick() {
    if (isBusy) return;
    setFormError(null);
    setPending("microsoft");
    try {
      await signInWithMicrosoft();
    } finally {
      setPending(null);
    }
  }

  // Runs when the "Sign in" button is clicked OR Enter is pressed in a field.
  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser from reloading the page
    if (isBusy) return;

    // Hide the old error first, so screen readers announce it again if it comes back.
    setFormError(null);

    const credentials = { email: email.trim(), password };
    const errors = validate(credentials);
    setFieldErrors(errors);

    if (errors.email) {
      emailRef.current?.focus();
      return;
    }
    if (errors.password) {
      passwordRef.current?.focus();
      return;
    }

    setPending("email");
    try {
      const result = await signInWithEmail(credentials);
      if (!result.ok) {
        setFormError(GENERIC_LOGIN_ERROR);
      }
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <MicrosoftSignInButton
        onClick={handleMicrosoftClick}
        loading={pending === "microsoft"}
        disabled={isBusy}
      />

      <Divider label="or sign in with email" />

      {/* noValidate turns off the browser's own pop-up messages, so ours are shown instead. */}
      <form
        onSubmit={handleEmailSubmit}
        noValidate
        aria-label="Sign in with email"
        className="flex flex-col gap-4"
      >
        <Input
          ref={emailRef}
          id="email"
          name="email"
          type="email"
          label="Email"
          placeholder="name@company.com"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setFieldErrors((previous) => ({ ...previous, email: undefined }));
          }}
          error={fieldErrors.email}
        />

        <div className="flex flex-col gap-2">
          <PasswordInput
            ref={passwordRef}
            id="password"
            name="password"
            label="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setFieldErrors((previous) => ({ ...previous, password: undefined }));
            }}
            error={fieldErrors.password}
          />

          {/* The /forgot-password page will be built in a later branch. */}
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="rounded-sm text-sm font-medium text-link underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          loading={pending === "email"}
          loadingText="Signing in…"
          disabled={isBusy}
        >
          Sign in
        </Button>

        {/* Generic error area. Shown after a failed sign-in. */}
        {formError && <Alert>{formError}</Alert>}
      </form>
    </div>
  );
}
