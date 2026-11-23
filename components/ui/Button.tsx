import type { ComponentProps, ReactNode } from "react";
import { Spinner } from "./Spinner";

type ButtonVariant = "primary" | "outline";

type ButtonProps = ComponentProps<"button"> & {
  /** "primary" = the one red action on a screen. "outline" = neutral white button. */
  variant?: ButtonVariant;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  /** Text shown instead of the normal label while loading, e.g. "Signing in…". */
  loadingText?: string;
  /** Optional icon shown before the label (replaced by the spinner while loading). */
  icon?: ReactNode;
};

// Shared by every button: 48px tall, 8px radius, Instrument Sans 500 at 16px.
const baseClasses =
  "inline-flex h-12 w-full items-center justify-center gap-3 rounded-control px-4 py-3 font-sans text-base font-medium transition disabled:cursor-not-allowed disabled:opacity-70";

const variantClasses: Record<ButtonVariant, string> = {
  // Red. Use it for ONE main action per screen only.
  primary: "bg-primary text-primary-foreground enabled:hover:shadow-card",
  // White with a thin grey border (used for "Sign in with Microsoft").
  outline: "border border-border bg-card text-foreground enabled:hover:bg-accent",
};

export function Button({
  variant = "primary",
  loading = false,
  loadingText,
  icon,
  disabled,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
