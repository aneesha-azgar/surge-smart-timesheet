import type { ReactNode } from "react";
import { cn } from "./cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center animate-fade", className)}>
      <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-tint text-ink" aria-hidden>
        {icon}
      </span>
      <p className="font-heading text-base font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-text-body">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("rounded-btn bg-tint animate-shimmer", className)} aria-hidden />;
}

export function Callout({
  tone = "neutral",
  icon,
  title,
  children,
  className,
}: {
  tone?: "neutral" | "info" | "warning" | "success" | "danger";
  icon?: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "bg-surface-subtle border-hairline text-ink-soft",
    info: "bg-info-tint border-transparent text-info",
    warning: "bg-warning-tint border-transparent text-warning",
    success: "bg-success-tint border-transparent text-success",
    danger: "bg-danger-tint border-transparent text-danger",
  };
  return (
    <div className={cn("flex gap-2.5 rounded-btn border px-3 py-2.5 text-sm", tones[tone], className)}>
      {icon && <span className="mt-0.5 shrink-0" aria-hidden>{icon}</span>}
      <div className="min-w-0">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? "mt-0.5" : undefined}>{children}</div>}
      </div>
    </div>
  );
}
