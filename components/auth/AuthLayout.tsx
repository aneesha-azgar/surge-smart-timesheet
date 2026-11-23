import type { ReactNode } from "react";
import { SurgeLogo } from "@/components/brand/SurgeLogo";

type AuthLayoutProps = {
  /** The content of the white card (heading, form, notes). */
  children: ReactNode;
};

/**
 * Shared layout for the sign-in style pages (Login, Forgot password, Accept invite).
 *
 * Desktop (lg and up): dark brand panel on the left, white card on the right.
 * Mobile: one column. The brand panel becomes a short dark header above the card.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      {/* Brand panel */}
      <section
        aria-label="Surge Smart Timesheet"
        className="flex flex-col gap-5 bg-panel px-5 py-9 text-panel-foreground sm:px-9 lg:w-1/2 lg:p-9"
      >
        <SurgeLogo className="text-3xl" />

        <div className="flex max-w-lg flex-col gap-4 lg:my-auto">
          <p className="font-display text-display-sm font-semibold lg:text-display-lg">
            Smart Timesheet
            {/* Lighter second line (Inter Tight 300) */}
            <span className="block font-light">for the Surge team</span>
          </p>
          <p className="text-base leading-body text-panel-muted lg:text-lg">
            Log your hours, track projects and submit timesheets in one place.
          </p>
        </div>
      </section>

      {/* Card column + footer */}
      <div className="flex flex-1 flex-col bg-background lg:w-1/2">
        <main className="flex flex-1 items-center justify-center px-5 py-9 sm:px-9">
          <div className="w-full max-w-md rounded-card border border-border bg-card p-5 text-card-foreground sm:p-9">
            {children}
          </div>
        </main>

        <footer className="px-5 pb-9 text-center text-sm text-muted-foreground">
          © Surge Global
        </footer>
      </div>
    </div>
  );
}
