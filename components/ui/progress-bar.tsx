import { cn } from "./cn";

/**
 * Thin meter. Width animates when the value changes (CSS transition, so it
 * respects prefers-reduced-motion). The track is a lighter step of the fill.
 */
export function ProgressBar({
  value,
  max,
  label,
  tone = "ink",
  className,
  size = "md",
}: {
  value: number;
  max: number;
  label: string;
  tone?: "ink" | "success" | "warning" | "brand";
  className?: string;
  size?: "sm" | "md";
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill = {
    ink: "bg-chart-ink",
    success: "bg-success",
    warning: "bg-warning",
    brand: "bg-brand-red",
  }[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value * 100) / 100}
      className={cn("w-full overflow-hidden rounded-pill bg-chart-track", size === "sm" ? "h-1.5" : "h-2", className)}
    >
      <div
        className={cn("surge-bar h-full rounded-pill transition-[width] duration-700 ease-[var(--ease-out-soft)]", fill)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
