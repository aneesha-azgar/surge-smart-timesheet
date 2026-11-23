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
      {/* Brand panel: just the logo, so it fits whatever the app grows into */}
      <section
        aria-label="Surge"
        className="bg-panel px-5 py-9 text-panel-foreground sm:px-9 lg:w-1/2 lg:p-9"
      >
        <SurgeLogo className="text-3xl" />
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
