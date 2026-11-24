import type { ReactNode } from "react";
import { cn } from "./cn";

/**
 * KPI tile: label · value · supporting detail · optional meter/footer.
 * Values use proportional figures (no tabular-nums) per the dataviz guide.
 */
export function StatCard({
  label,
  value,
  unit,
  detail,
  icon,
  footer,
  index = 0,
  emphasis = false,
}: {
  label: string;
  value: ReactNode;
  unit?: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
  footer?: ReactNode;
  index?: number;
  emphasis?: boolean;
}) {
  return (
    <div
      className={cn(
        "group flex min-h-[148px] flex-col rounded-card border bg-card p-5 animate-enter transition-[border-color,box-shadow] duration-200 hover:shadow-card",
        emphasis ? "border-foreground/25" : "border-border",
      )}
      style={{ animationDelay: `${60 + index * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {icon && (
          <span className="flex size-8 items-center justify-center rounded-control bg-accent text-heading transition-colors duration-200 group-hover:bg-panel group-hover:text-panel-foreground" aria-hidden>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 flex items-baseline gap-1.5 font-display text-kpi font-semibold text-heading">
        {value}
        {unit && <span className="font-sans text-base font-medium text-muted-foreground">{unit}</span>}
      </p>
      {detail && <div className="mt-1 text-sm text-muted-foreground">{detail}</div>}
      {footer && <div className="mt-auto pt-3">{footer}</div>}
    </div>
  );
}
