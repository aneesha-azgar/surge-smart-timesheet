import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "@/components/auth/LoginForm";
import { Alert } from "@/components/ui/Alert";

// Browser tab title: "Sign in | Surge Smart Timesheet" (see the template in app/layout.tsx).
export const metadata: Metadata = {
  title: "Sign in",
};

// This page is a Server Component (the default). Only <LoginForm /> runs in the browser.
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthLayout>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-display-sm font-semibold text-heading sm:text-display-md">
          Sign in
        </h1>
        <p className="text-base leading-body text-muted-foreground">
          Use your Surge Microsoft 365 work account to continue.
        </p>
      </div>

      {/* Reading the address bar needs a real request, so it waits inside <Suspense>. */}
      <Suspense fallback={null}>
        <SignInProblem searchParams={searchParams} />
      </Suspense>

      <div className="mt-9">
        <LoginForm />
      </div>

      {/* No public sign-up: accounts are created by an admin.
          First-time users confirm their Microsoft account on /get-started. */}
      <div className="mt-9 flex flex-col gap-1 border-t border-border pt-5 text-center text-sm leading-body text-muted-foreground">
        <p>
          First time here?{" "}
          <Link href="/get-started" className="rounded-sm font-medium text-link underline-offset-4 hover:underline">
            Set up your account
          </Link>
        </p>
        <p>Don&apos;t have access? Contact your administrator.</p>
      </div>
    </AuthLayout>
  );
}

/** Auth.js sends people back here as /login?error=AccessDenied when sign-in didn't work. */
async function SignInProblem({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  if (!error) return null;

  // Only our own wording is shown, never text from the address bar.
  return (
    <Alert className="mt-5">
      {error === "AccessDenied"
        ? "Your account doesn't have access, contact your administrator."
        : "Sign-in didn't complete. Please try again."}
    </Alert>
  );
}
