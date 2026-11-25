import type { ComponentProps, ReactNode } from "react";
import { FieldLabel, FieldMessage, fieldControlClasses, fieldDescribedBy } from "./Input";

type TextareaProps = ComponentProps<"textarea"> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
};

/** A labelled multi-line field that matches <Input>. */
export function Textarea({ id, label, error, hint, optional, className = "", ...rest }: TextareaProps) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} label={label} optional={optional} />
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        className={`min-h-24 py-3 ${fieldControlClasses} ${className}`}
        {...rest}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
