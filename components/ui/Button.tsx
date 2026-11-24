import type { ComponentProps, ReactNode } from "react";
import { Spinner } from "./Spinner";

/**
 * "primary" = the one red action on a screen. "outline" = neutral white button.
 * Dashboard additions: "dark" (confident inline action, e.g. Approve),
 * "ghost" (low-emphasis toolbar action) and "danger" (declining / deleting).
 */
export type ButtonVariant = "primary" | "outline" | "dark" | "ghost" | "danger";

/**
 * "block" (default) = the original 48px full-width button used on the sign-in screens.
 * "md" (40px) and "sm" (32px) = inline sizes for dense application screens.
 */
export type ButtonSize = "block" | "md" | "sm";

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  /** Text shown instead of the normal label while loading, e.g. "Signing in…". */
  loadingText?: string;
  /** Optional icon shown before the label (replaced by the spinner while loading). */
  icon?: ReactNode;
};

// Shared by every button: 8px radius, Instrument Sans 500.
const baseClasses =
  "inline-flex items-center justify-center rounded-control font-sans font-medium transition disabled:cursor-not-allowed disabled:opacity-70";

const sizeClasses: Record<ButtonSize, string> = {
  // 48px tall, full width, 16px text (sign-in screens).
  block: "h-12 w-full gap-3 px-4 py-3 text-base",
  md: "h-10 shrink-0 gap-2 px-4 text-sm whitespace-nowrap",
  sm: "h-8 shrink-0 gap-1.5 px-3 text-sm whitespace-nowrap",
};

const variantClasses: Record<ButtonVariant, string> = {
  // Red. Use it for ONE main action per screen only.
  primary: "bg-primary text-primary-foreground enabled:hover:shadow-card",
  // White with a thin grey border (used for "Sign in with Microsoft").
  outline: "border border-border bg-card text-foreground enabled:hover:bg-accent",
  // Charcoal: confident inline actions on dense screens.
  dark: "bg-panel text-panel-foreground enabled:hover:bg-heading",
  // No fill until hovered.
  ghost: "text-foreground enabled:hover:bg-accent",
  // Declining or deleting. Maroon text, not red: red is reserved for the primary action.
  danger: "border border-border bg-card text-destructive enabled:hover:bg-destructive-tint",
};

/**
 * Button classes, also used to style links that look like buttons.
 * White on brand red is exactly 4.5:1, so primary labels never go below 16px.
 */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "block",
  className = "",
  { forLink = false }: { forLink?: boolean } = {},
): string {
  const sizeClass = variant === "primary" ? sizeClasses[size].replace("text-sm", "text-base") : sizeClasses[size];
  // Links have no :enabled state, so their hover styles apply directly.
  const variantClass = forLink ? variantClasses[variant].replaceAll("enabled:hover:", "hover:") : variantClasses[variant];
  return `${baseClasses} ${sizeClass} ${variantClass} ${className}`.trim();
}

export function Button({
  variant = "primary",
  size = "block",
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
      className={buttonClasses(variant, size, className)}
      {...rest}
    >
      {loading ? <Spinner className={size === "block" ? "size-5" : "size-4"} /> : icon}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
