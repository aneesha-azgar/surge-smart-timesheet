"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { HeaderData } from "@/lib/queries/views";
import { Avatar } from "@/components/ui/identity";
import { cn } from "@/components/ui/cn";
import { navFor, ROLE_LABEL } from "./nav";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-btn bg-brand-red font-heading text-lg font-semibold text-white"
        aria-hidden
      >
        s
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block font-heading text-[17px] font-semibold tracking-tight text-ink">surge</span>
          <span className="block truncate text-xs text-text-body">Smart Timesheets</span>
        </span>
      )}
    </span>
  );
}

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
    <nav aria-label="Main navigation" className="flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center border-b border-hairline", iconOnly ? "justify-center px-2" : "justify-between px-4")}>
        <Link href="/dashboard" onClick={onNavigate} className="rounded-btn" aria-label="Surge Smart Timesheets home">
          <BrandMark compact={iconOnly} />
        </Link>
        {variant === "rail" && !iconOnly && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden size-8 items-center justify-center rounded-btn text-ink-soft hover:bg-tint lg:inline-flex"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="surge-scroll flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.label} className="mb-5 last:mb-0">
            {!iconOnly && (
              <p className="mb-1.5 px-3 text-xs font-medium tracking-wide text-ink-soft uppercase">{section.label}</p>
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
                        "group relative flex h-10 items-center gap-3 rounded-btn text-[15px] transition-colors duration-150",
                        iconOnly ? "justify-center px-0" : "px-3",
                        active ? "bg-tint font-medium text-ink" : "text-ink-soft hover:bg-surface-subtle hover:text-ink",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-2 bottom-2 left-0 w-[3px] origin-center rounded-pill bg-brand-red transition-transform duration-200 ease-[var(--ease-out-soft)]",
                          active ? "scale-y-100" : "scale-y-0",
                        )}
                        aria-hidden
                      />
                      <Icon className={cn("size-[18px] shrink-0", active ? "text-ink" : "text-ink-soft group-hover:text-ink")} aria-hidden />
                      {iconOnly ? (
                        <span className="sr-only">{item.label}</span>
                      ) : (
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      )}
                      {badge > 0 &&
                        (iconOnly ? (
                          <span className="absolute top-1.5 right-2 size-2 rounded-full bg-brand-red" aria-label={`${badge} pending`} />
                        ) : (
                          <span className="min-w-5 rounded-pill bg-surface-dark px-1.5 text-center text-xs leading-5 font-medium text-white">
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

      <div className={cn("shrink-0 border-t border-hairline p-3", iconOnly && "flex flex-col items-center gap-2")}>
        {iconOnly && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden size-9 items-center justify-center rounded-btn text-ink-soft hover:bg-tint lg:inline-flex"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="size-4" aria-hidden />
          </button>
        )}
        <div className={cn("flex items-center gap-3 rounded-btn", !iconOnly && "bg-surface-subtle px-3 py-2.5")}>
          <Avatar name={header.viewer.name} size={iconOnly ? "sm" : "md"} />
          {!iconOnly && (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{header.viewer.name}</p>
              <p className="truncate text-xs text-ink-soft">{ROLE_LABEL[header.viewer.role]}</p>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
