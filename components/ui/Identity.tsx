import { CalendarDays, GitCommitHorizontal, SquareKanban, type LucideIcon } from "lucide-react";
import type { ActivitySource } from "@/lib/domain/types";
import { initials } from "@/lib/domain/format";
import { cn } from "./cn";

export const SOURCE_META: Record<ActivitySource, { label: string; short: string; icon: LucideIcon; what: string }> = {
  outlook: {
    label: "Outlook calendar",
    short: "Outlook",
    icon: CalendarDays,
    what: "Microsoft 365 calendar: meeting title, time and your response. Never email content.",
  },
  jira: {
    label: "Jira",
    short: "Jira",
    icon: SquareKanban,
    what: "Issue keys, status changes and assignments on your issues.",
  },
  github: {
    label: "GitHub",
    short: "GitHub",
    icon: GitCommitHorizontal,
    what: "Commit, pull request and review timestamps. Never code or diffs.",
  },
};

export function SourceBadge({ source, className }: { source: ActivitySource; className?: string }) {
  const meta = SOURCE_META[source];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {meta.short}
    </span>
  );
}

export function SourceIcon({ source, className }: { source: ActivitySource; className?: string }) {
  const Icon = SOURCE_META[source].icon;
  return (
    <span
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-muted text-heading", className)}
      aria-hidden
    >
      <Icon className="size-[18px]" />
    </span>
  );
}

/** Identity dot + name. The dot is decoration; the name carries meaning. */
export function ProjectLabel({
  project,
  showCode = false,
  className,
}: {
  project: { name: string; code: string; colour: string };
  showCode?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: project.colour }} aria-hidden />
      <span className="truncate">{project.name}</span>
      {showCode && <span className="shrink-0 text-xs text-muted-foreground">{project.code}</span>}
    </span>
  );
}

export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-11 text-sm" };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-panel font-medium tracking-wide text-panel-foreground",
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
