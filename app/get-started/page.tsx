import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FirstSignInForm } from "@/components/auth/FirstSignInForm";

// Browser tab title: "Set up your account | Surge Smart Timesheet" (see the template in app/layout.tsx).
export const metadata: Metadata = {
  title: "Set up your account",
};

const STEPS = [
  {
    title: "Your administrator adds you",
    text: "HR or an administrator creates your account and sets your role, department and projects. You don't choose these here.",
  },
  {
    title: "Confirm your Microsoft account",
    text: "Sign in once on Microsoft's page. Microsoft may ask you to approve access for Smart Timesheet. Smart Timesheet never sees your Microsoft password.",
  },
] as const;

/**
 * First-time setup. This is not a public sign-up: accounts are created by an admin
 * (backlog PB23), and people sign in with their Microsoft 365 work account (PB01).
 * This page is a Server Component. Only <FirstSignInForm /> runs in the browser.
 */
export default function GetStartedPage() {
  return (
    <AuthLayout>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-display-sm font-semibold text-heading sm:text-display-md">
          Set up your account
        </h1>
        <p className="text-base leading-body text-muted-foreground">
          First time here? Smart Timesheet uses your Surge Microsoft 365 work account.
        </p>
      </div>

      {/* role="list" keeps list semantics in Safari, which drops them when list markers are hidden. */}
      <ol role="list" className="mt-9 flex flex-col gap-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-semibold text-heading"
            >
              {index + 1}
            </span>
            <div className="flex flex-col gap-1">
              <p className="text-base font-medium text-heading">{step.title}</p>
              <p className="text-sm leading-body text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-9">
        <FirstSignInForm />
      </div>

      <div className="mt-9 flex flex-col gap-1 border-t border-border pt-5 text-center text-sm leading-body text-muted-foreground">
        <p>
          Already set up?{" "}
          <Link href="/login" className="rounded-sm font-medium text-link underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
        <p>Not added yet? Contact your administrator.</p>
      </div>
    </AuthLayout>
  );
}
