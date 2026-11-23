import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "./cn";

const control =
  "w-full rounded-btn border bg-surface px-3 text-sm text-ink-control placeholder:text-text-body transition-[border-color,box-shadow] duration-150 focus:outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10 disabled:bg-surface-subtle";

export function Field({
  label,
  hint,
  error,
  children,
  className,
  optional,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink-soft">
        {label}
        {optional && <span className="ml-1 font-normal text-text-body">(optional)</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-text-body">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return (
    <input
      className={cn(control, "h-10", rest["aria-invalid"] ? "border-danger" : "border-hairline", className)}
      {...rest}
    />
  );
}

export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <select
      className={cn(control, "h-10 pr-8", rest["aria-invalid"] ? "border-danger" : "border-hairline", className)}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(control, "min-h-20 py-2", rest["aria-invalid"] ? "border-danger" : "border-hairline", className)}
      {...rest}
    />
  );
}

export function Checkbox({ label, description, ...rest }: ComponentProps<"input"> & { label: ReactNode; description?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 rounded border-hairline accent-[var(--color-surface-dark)]"
        {...rest}
      />
      <label htmlFor={id} className="text-sm text-ink-soft">
        <span className="font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-text-body">{description}</span>}
      </label>
    </div>
  );
}
