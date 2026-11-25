import type { ComponentProps, ReactNode } from "react";
import { FieldLabel, FieldMessage, fieldControlClasses, fieldDescribedBy } from "./Input";

type SelectProps = ComponentProps<"select"> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
};

/** A labelled <select> that matches <Input> (same label, height, border and error message). */
export function Select({ id, label, error, hint, optional, className = "", children, ...rest }: SelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} label={label} optional={optional} />
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        className={`h-12 pr-10 ${fieldControlClasses} ${className}`}
        {...rest}
      >
        {children}
      </select>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
