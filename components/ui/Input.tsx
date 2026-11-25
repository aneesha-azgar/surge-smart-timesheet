import type { ComponentProps, ReactNode } from "react";
import { AlertCircleIcon } from "./icons";

type InputProps = ComponentProps<"input"> & {
  /** Required: links the <label> to the <input>, and is used to build the error message id. */
  id: string;
  /** Visible label text above the input. */
  label: string;
  /** Inline error message. When set, the input gets an error-coloured border and screen readers read the message. */
  error?: string;
  /** Helper text under the field (hidden while an error is shown). */
  hint?: ReactNode;
  /** Adds "(optional)" after the label. */
  optional?: boolean;
  /** Something to show inside the input on the right, e.g. the password Show/Hide button. */
  endAdornment?: ReactNode;
};

/** Control styling shared by Input, Select and Textarea so every form field looks the same. */
export const fieldControlClasses =
  "w-full rounded-control border border-input bg-card px-4 text-base text-input-foreground placeholder:text-muted-foreground aria-invalid:border-destructive disabled:bg-muted";

/** The label row shared by Input, Select and Textarea. */
export function FieldLabel({ htmlFor, label, optional }: { htmlFor: string; label: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
      {label}
      {optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}
    </label>
  );
}

/** Error or hint text shared by Input, Select and Textarea. */
export function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <p id={`${id}-error`} className="flex items-center gap-1 text-sm text-destructive">
        <AlertCircleIcon className="size-4 shrink-0" />
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {hint}
      </p>
    );
  }
  return null;
}

/** aria-describedby value pointing at the visible error or hint. */
export function fieldDescribedBy(id: string, error?: string, hint?: ReactNode): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

/**
 * A labelled text input with an optional inline error message.
 * Pass any normal <input> props too (type, name, autoComplete, value, onChange, ref...).
 */
export function Input({
  id,
  label,
  error,
  hint,
  optional,
  endAdornment,
  className = "",
  ...rest
}: InputProps) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} label={label} optional={optional} />

      <div className="relative">
        <input
          id={id}
          // aria-invalid + aria-describedby make screen readers announce the error with the field.
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, error, hint)}
          className={`h-12 py-3 ${fieldControlClasses} ${endAdornment ? "pr-20" : ""} ${className}`}
          {...rest}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {endAdornment}
          </div>
        )}
      </div>

      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
