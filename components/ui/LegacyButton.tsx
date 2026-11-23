import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "./cn";

/**
 * Button hierarchy
 * - primary   Brand red. One per view, for the main commitment (submit).
 *             Labels stay at 16px: white on #E91D27 is exactly 4.5:1.
 * - dark      Charcoal. Confident inline actions (Accept, Approve).
 * - secondary Outlined. Everyday actions.
 * - ghost     Low-emphasis, toolbar style.
 * - danger    Outlined maroon for destructive or declining actions.
 */
export type ButtonVariant = "primary" | "dark" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-btn font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand-red text-white text-base hover:bg-brand-red-strong",
  dark: "bg-surface-dark text-white hover:bg-ink",
  secondary: "border border-hairline bg-surface text-ink-soft hover:border-[#c9c9c9] hover:bg-surface-subtle",
  ghost: "text-ink-soft hover:bg-tint",
  danger: "border border-hairline bg-surface text-danger hover:border-danger/40 hover:bg-danger-tint",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-base",
};

export function buttonClasses(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  // Primary labels are never smaller than 16px (contrast guidance).
  const sizeClass = variant === "primary" ? sizes[size].replace("text-sm", "text-base") : sizes[size];
  return cn(base, sizeClass, variants[variant], className);
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  pending?: boolean;
}

export function Button({ variant, size, icon, pending, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...rest}
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends ComponentProps<typeof Link> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

export function ButtonLink({ variant, size, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({
  label,
  className,
  children,
  type = "button",
  ...rest
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-btn text-ink-soft transition-colors duration-150 hover:bg-tint disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
