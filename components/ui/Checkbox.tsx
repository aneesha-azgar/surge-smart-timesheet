import type { ComponentProps, ReactNode } from "react";

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
  id: string;
  label: ReactNode;
  /** Extra explanation under the label. */
  description?: ReactNode;
};

/** A checkbox with a clickable label and optional description. */
export function Checkbox({ id, label, description, className = "", ...rest }: CheckboxProps) {
  return (
    <div className="flex items-start gap-3">
      <input id={id} type="checkbox" className={`mt-0.5 size-4 shrink-0 accent-panel ${className}`} {...rest} />
      <label htmlFor={id} className="text-sm text-foreground">
        <span className="font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-muted-foreground">{description}</span>}
      </label>
    </div>
  );
}
