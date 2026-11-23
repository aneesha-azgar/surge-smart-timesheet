import type { ComponentProps, ReactNode } from "react";
import { AlertCircleIcon } from "./icons";

type InputProps = ComponentProps<"input"> & {
  /** Required: links the <label> to the <input>, and is used to build the error message id. */
  id: string;
  /** Visible label text above the input. */
  label: string;
  /** Inline error message. When set, the input gets an error-coloured border and screen readers read the message. */
  error?: string;
  /** Something to show inside the input on the right, e.g. the password Show/Hide button. */
  endAdornment?: ReactNode;
};

/**
 * A labelled text input with an optional inline error message.
 * Pass any normal <input> props too (type, name, autoComplete, value, onChange, ref...).
 */
export function Input({
  id,
  label,
  error,
  endAdornment,
  className = "",
  ...rest
}: InputProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          // aria-invalid + aria-describedby make screen readers announce the error with the field.
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`h-12 w-full rounded-control border border-input bg-card px-4 py-3 text-base text-input-foreground placeholder:text-muted-foreground aria-invalid:border-destructive ${
            endAdornment ? "pr-20" : ""
          } ${className}`}
          {...rest}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {endAdornment}
          </div>
        )}
      </div>

      {error && (
        <p id={errorId} className="flex items-center gap-1 text-sm text-destructive">
          <AlertCircleIcon className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
