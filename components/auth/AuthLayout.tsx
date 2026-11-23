import type { ReactNode } from "react";
import { SurgeLineArt } from "@/components/brand/SurgeLineArt";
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
      {/* Brand panel: the logo plus decorative motion (see SurgeLineArt) */}
      <section
        aria-label="Surge"
        className="relative overflow-hidden bg-panel px-5 py-9 text-panel-foreground sm:px-9 lg:w-1/2 lg:p-9"
      >
        {/* Soft red glow in the bottom-right corner (decorative) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-1/4 -bottom-1/2 aspect-square w-[120%] rounded-full bg-radial from-panel-accent/25 to-transparent to-70% motion-safe:animate-glow-in lg:-bottom-1/4"
        />

        {/* Self-drawing line art. Mobile: small, on the right of the header strip.
            Desktop: full width along the bottom of the panel. */}
        <SurgeLineArt className="pointer-events-none absolute right-0 bottom-0 h-full w-auto lg:h-auto lg:w-full" />

        {/* `relative` keeps the logo on top of the decoration */}
        <SurgeLogo className="relative text-3xl motion-safe:animate-fade-in" />
      </section>

      {/* Card column + footer */}
      <div className="flex flex-1 flex-col bg-background lg:w-1/2">
        <main className="flex flex-1 items-center justify-center px-5 py-9 sm:px-9">
          {/* The card fades up into place on load, like the reveals on surge.global */}
          <div className="w-full max-w-md rounded-card border border-border bg-card p-5 text-card-foreground sm:p-9 motion-safe:animate-fade-up">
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
