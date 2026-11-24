import type { ComponentProps } from "react";

type IconButtonProps = ComponentProps<"button"> & {
  /** Accessible name. Icon-only buttons must always have one. */
  label: string;
};

/** A square, icon-only button (e.g. open menu, notifications). */
export function IconButton({ label, className = "", children, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-control text-foreground transition hover:bg-accent disabled:opacity-50 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
