import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "@/components/auth/LoginForm";

// Browser tab title: "Sign in | Surge Smart Timesheet" (see the template in app/layout.tsx).
export const metadata: Metadata = {
  title: "Sign in",
};

// This page is a Server Component (the default). Only <LoginForm /> runs in the browser.
export default function LoginPage() {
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

      <div className="mt-9">
        <LoginForm />
      </div>

      {/* No public sign-up: accounts are created by an admin. */}
      <p className="mt-9 border-t border-border pt-5 text-center text-sm leading-body text-muted-foreground">
        Don&apos;t have access? Contact your administrator.
      </p>
    </AuthLayout>
  );
}
