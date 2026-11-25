import type { ReactNode } from "react";
import {
  Check,
  CircleDashed,
  CircleExclamationPoint,
  Clock,
  TriangleExclamationPoint,
  type LucideIcon,
} from "lucide-react";
import type { Tone } from "@/lib/domain/workflow";
import { cn } from "./cn";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-accent text-foreground",
  info: "bg-info-tint text-info",
  success: "bg-success-tint text-success",
  warning: "bg-warning-tint text-warning",
  danger: "bg-destructive-tint text-destructive",
};

const toneIcons: Record<Tone, LucideIcon> = {
  neutral: CircleDashed,
  info: Clock,
  success: Check,
  warning: TriangleExclamationPoint,
  danger: CircleExclamationPoint,
};

/**
 * Status is never colour alone: every badge pairs a tone with an icon and a
 * text label (WCAG 1.4.1).
 */
export function StatusBadge({
  tone,
  label,
  icon,
  className,
  size = "md",
}: {
  tone: Tone;
  label: string;
  icon?: LucideIcon;
  className?: string;
  size?: "sm" | "md";
}) {
  const Icon = icon ?? toneIcons[tone];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-pill font-medium whitespace-nowrap transition-colors duration-200",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-0.5 text-[13px]",
        toneClasses[tone],
        className,
      )}
    >
      <Icon className={size === "sm" ? "size-3" : "size-3.5"} aria-hidden strokeWidth={2.25} />
      {label}
    </span>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-pill bg-accent px-2 py-0.5 text-xs font-medium text-foreground", className)}>
      {children}
    </span>
  );
}
