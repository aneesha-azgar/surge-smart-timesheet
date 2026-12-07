"use client"; // Runs in the browser: it uses state and events.

import { useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { signInWithEmailAction, signInWithMicrosoftAction } from "@/lib/server/auth-actions";
import { MicrosoftSignInButton } from "./MicrosoftSignInButton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";

/* ------------------------------------------------------------------------
   Settings and helpers
   ------------------------------------------------------------------------ */

// Shown when the server can't be reached at all (for example, no internet connection).
const CONNECTION_ERROR = "Something went wrong. Please check your connection and try again.";

// Simple "something@something.something" check. The server checks again.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Credentials = { email: string; password: string };
type FieldErrors = { email?: string; password?: string };
type SignInMethod = "microsoft" | "email";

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
  // Microsoft errors appear under the Microsoft button, email errors under the form.
  const [microsoftError, setMicrosoftError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // isBusy stays true until the sign-in fails or the next page has loaded.
  const [isBusy, startTransition] = useTransition();
  const [method, setMethod] = useState<SignInMethod | null>(null);
  const pending = isBusy ? method : null;

  // Used to move the cursor to the first field with an error.
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  /**
   * Runs one of the sign-in Server Actions. When it works, the server redirects to the
   * next page. The code after `await` only runs when sign-in failed.
   */
  function startSignIn(
    nextMethod: SignInMethod,
    action: () => Promise<{ error: string }>,
    showError: (message: string) => void,
  ) {
    setMethod(nextMethod);
    startTransition(async () => {
      try {
        const failure = await action();
        showError(failure.error);
      } catch (error) {
        setPassword(""); // Next.js may keep this page in memory, so don't leave a password in it
        unstable_rethrow(error); // a redirect is how Next.js reports success: let it continue
        showError(CONNECTION_ERROR);
      }
    });
  }

  function handleMicrosoftClick() {
    if (isBusy) return;
    setMicrosoftError(null);
    setFormError(null);
    startSignIn("microsoft", signInWithMicrosoftAction, setMicrosoftError);
  }

  // Runs when the "Sign in" button is clicked OR Enter is pressed in a field.
  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser from reloading the page
    if (isBusy) return;

    // Hide the old errors first, so screen readers announce them again if they come back.
    setMicrosoftError(null);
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

    // Sent as FormData because Next.js prints other arguments, so a password, in the dev terminal.
    const formData = new FormData(event.currentTarget);
    startSignIn("email", () => signInWithEmailAction(formData), setFormError);
  }

  return (
    <div className="flex flex-col gap-5">
      <MicrosoftSignInButton
        onClick={handleMicrosoftClick}
        loading={pending === "microsoft"}
        disabled={isBusy}
      />
      {microsoftError && <Alert>{microsoftError}</Alert>}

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
