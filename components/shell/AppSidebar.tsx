"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { HeaderData } from "@/lib/queries/views";
import { SurgeLogo } from "@/components/brand/SurgeLogo";
import { Avatar } from "@/components/ui/Identity";
import { cn } from "@/components/ui/cn";
import { navFor, ROLE_LABEL } from "./nav";

/**
 * Shared Surge logo plus the product name. `onPanel` = white on the dark
 * navigation panel (same treatment as the sign-in brand panel).
 */
export function BrandMark({ compact = false, onPanel = false }: { compact?: boolean; onPanel?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col leading-none">
      <SurgeLogo className={cn(compact ? "text-xl" : "text-2xl", onPanel ? "text-panel-foreground" : "text-heading")} />
      {!compact && (
        <span className={cn("mt-1 block truncate text-xs", onPanel ? "text-panel-muted" : "text-muted-foreground")}>
          Smart Timesheets
        </span>
      )}
    </span>
  );
}

/**
 * Main navigation on the dark brand panel. Every colour comes from the
 * shared panel tokens; the red active marker uses --panel-accent, the same
 * decorative accent as the sign-in line art.
 */
export function AppSidebar({
  header,
  collapsed,
  onToggleCollapsed,
  onNavigate,
  variant,
}: {
  header: HeaderData;
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
  variant: "rail" | "drawer";
}) {
  const pathname = usePathname();
  const sections = navFor(header.viewer.role);
  // Rail shows icons only when collapsed (lg) and always at tablet width (md).
  const iconOnly = variant === "rail" && collapsed;

  return (
    <nav aria-label="Main navigation" className="surge-on-panel flex h-full flex-col bg-panel text-panel-foreground">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-panel-foreground/10",
          iconOnly ? "justify-center px-2" : "justify-between px-5",
        )}
      >
        <Link href="/dashboard" onClick={onNavigate} className="rounded-control" aria-label="Surge Smart Timesheets home">
          <BrandMark compact={iconOnly} onPanel />
        </Link>
        {variant === "rail" && !iconOnly && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden size-8 items-center justify-center rounded-control text-panel-muted transition hover:bg-panel-foreground/10 hover:text-panel-foreground lg:inline-flex"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="surge-scroll flex-1 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section.label} className="mb-5 last:mb-0">
            {!iconOnly && (
              <p className="mb-1.5 px-3 text-xs font-medium tracking-wide text-panel-muted uppercase">{section.label}</p>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const badge = item.badge ? header.badges[item.badge] : 0;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={iconOnly ? item.label : undefined}
                      className={cn(
                        "group relative flex h-10 items-center gap-3 rounded-control text-[15px] transition-colors duration-150",
                        iconOnly ? "justify-center px-0" : "px-3",
                        active
                          ? "bg-panel-foreground/10 font-medium text-panel-foreground"
                          : "text-panel-muted hover:bg-panel-foreground/5 hover:text-panel-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-2 bottom-2 left-0 w-[3px] origin-center rounded-pill bg-panel-accent transition-transform duration-200 ease-[var(--ease-out-soft)]",
                          active ? "scale-y-100" : "scale-y-0",
                        )}
                        aria-hidden
                      />
                      <Icon className="size-[18px] shrink-0" aria-hidden />
                      {iconOnly ? (
                        <span className="sr-only">{item.label}</span>
                      ) : (
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      )}
                      {badge > 0 &&
                        (iconOnly ? (
                          <span className="absolute top-1.5 right-2 size-2 rounded-full bg-panel-accent" aria-label={`${badge} pending`} />
                        ) : (
                          <span className="min-w-5 rounded-pill bg-panel-foreground px-1.5 text-center text-xs leading-5 font-medium text-panel">
                            <span className="sr-only">, </span>
                            {badge}
                            <span className="sr-only"> pending</span>
                          </span>
                        ))}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className={cn("shrink-0 border-t border-panel-foreground/10 p-3", iconOnly && "flex flex-col items-center gap-2")}>
        {iconOnly && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden size-9 items-center justify-center rounded-control text-panel-muted transition hover:bg-panel-foreground/10 hover:text-panel-foreground lg:inline-flex"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="size-4" aria-hidden />
          </button>
        )}
        <div className={cn("flex items-center gap-3 rounded-control", !iconOnly && "bg-panel-foreground/5 px-3 py-2.5")}>
          <Avatar name={header.viewer.name} size={iconOnly ? "sm" : "md"} className="bg-panel-foreground/15" />
          {!iconOnly && (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-panel-foreground">{header.viewer.name}</p>
              <p className="truncate text-xs text-panel-muted">{ROLE_LABEL[header.viewer.role]}</p>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
