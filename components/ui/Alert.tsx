import type { ReactNode } from "react";
import { AlertCircleIcon } from "./icons";

type AlertProps = {
  children: ReactNode;
  className?: string;
};

/**
 * An error box, e.g. for "Incorrect email or password."
 * role="alert" makes screen readers read it out as soon as it appears.
 */
export function Alert({ children, className = "" }: AlertProps) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-control border border-destructive bg-muted px-4 py-3 text-sm font-medium text-destructive ${className}`}
    >
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}
