"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { Bell, CalendarRange, ChevronDown, LogOut, Menu, RotateCcw, UserRound } from "lucide-react";
import type { HeaderData } from "@/lib/queries/views";
import { formatLongDate, formatTimestamp, formatWeekRange } from "@/lib/domain/dates";
import { resetDemoDataAction } from "@/lib/server/actions/demo";
import { markNotificationsReadAction } from "@/lib/server/actions/timesheet";
import { signOutAction } from "@/lib/server/auth-actions";
import { Avatar } from "@/components/ui/Identity";
import { IconButton } from "@/components/ui/IconButton";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/components/ui/cn";
import { PAGE_TITLES } from "./nav";

/** Closes a popover on outside pointer-down or Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

function Popover({ open, children, className }: { open: boolean; children: ReactNode; className?: string }) {
  if (!open) return null;
  return (
    <div
      className={cn(
        "absolute top-[calc(100%+8px)] right-0 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-panel border border-border bg-card shadow-pop animate-enter",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AppHeader({ header, onOpenMenu }: { header: HeaderData; onOpenMenu: () => void }) {
  const pathname = usePathname();
  const section = pathname.split("/")[1] ?? "";
  const title = PAGE_TITLES[section] ?? "Workspace";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/85 md:px-6">
      <IconButton label="Open navigation" onClick={onOpenMenu} className="md:hidden">
        <Menu className="size-5" aria-hidden />
      </IconButton>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm">
          <li className="hidden truncate text-foreground sm:block">
            {header.viewer.roles.includes("project_manager") ? "Manager workspace" : "My workspace"}
          </li>
          <li className="hidden text-muted-foreground sm:block" aria-hidden>
            /
          </li>
          <li className="truncate font-medium text-heading" aria-current="page">
            {title}
          </li>
        </ol>
      </nav>

      <div
        className="hidden items-center gap-2 rounded-pill border border-border px-3 py-1.5 text-sm text-foreground lg:flex"
        title={formatLongDate(header.today)}
      >
        <CalendarRange className="size-4" aria-hidden />
        <span>
          <span className="font-medium text-heading">Week {header.weekNumber}</span>
          <span className="mx-1.5 text-muted-foreground" aria-hidden>
            ·
          </span>
          {formatWeekRange(header.weekStart)}
        </span>
      </div>

      <NotificationsMenu header={header} />
      <AccountMenu header={header} />
    </header>
  );
}

function NotificationsMenu({ header }: { header: HeaderData }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  useDismiss(ref, open, () => setOpen(false));

  return (
    <div className="relative" ref={ref}>
      <IconButton
        label={header.unread > 0 ? `Notifications, ${header.unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
        className="relative"
      >
        <Bell className="size-5" aria-hidden />
        {header.unread > 0 && (
          <span
            className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-pill bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground"
            aria-hidden
          >
            {header.unread}
          </span>
        )}
      </IconButton>
      <Popover open={open}>
        <div role="dialog" aria-label="Notifications">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-display font-semibold text-heading">Notifications</p>
            {header.unread > 0 && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await markNotificationsReadAction();
                    if (!result.ok) toast.show(result.error, { tone: "error" });
                  })
                }
                className="rounded-control px-2 py-1 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-50"
              >
                Mark all as read
              </button>
            )}
          </div>
          {header.notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
          ) : (
            <ul className="surge-scroll max-h-96 overflow-y-auto py-1">
              {header.notifications.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 transition-colors hover:bg-muted">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-heading">
                        {n.title}
                        {!n.read && <span className="sr-only"> (unread)</span>}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{n.body}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">{formatTimestamp(n.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Popover>
    </div>
  );
}

function AccountMenu({ header }: { header: HeaderData }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  useDismiss(ref, open, () => setOpen(false));
  const item = "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-foreground hover:bg-muted hover:text-heading disabled:opacity-50";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-control py-1 pr-1.5 pl-1 transition-colors hover:bg-accent"
      >
        <Avatar name={header.viewer.name} size="sm" />
        <span className="hidden text-left leading-tight md:block">
          <span className="block text-sm font-medium text-heading">{header.viewer.name}</span>
          <span className="block text-xs text-foreground">{header.viewer.roleLabel}</span>
        </span>
        <ChevronDown className="hidden size-4 text-foreground md:block" aria-hidden />
        <span className="sr-only md:hidden">Account menu for {header.viewer.name}</span>
      </button>
      <Popover open={open} className="w-64">
        <div role="menu" aria-label="Account" className="py-1">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-medium text-heading">{header.viewer.name}</p>
            <p className="text-xs text-foreground">
              {header.viewer.title} · {header.viewer.roleLabel}
            </p>
          </div>
          {header.isDemo && (
            <>
              {/* Signs out first; in demo mode that leads back to the persona picker. */}
              <form action={signOutAction}>
                <button role="menuitem" type="submit" className={item}>
                  <UserRound className="size-4" aria-hidden />
                  Switch demo persona
                </button>
              </form>
              <button
                role="menuitem"
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await resetDemoDataAction();
                    setOpen(false);
                    toast.show(result.ok ? result.message : result.error, { tone: result.ok ? "success" : "error" });
                  })
                }
                className={item}
              >
                <RotateCcw className="size-4" aria-hidden />
                Reset demo data
              </button>
            </>
          )}
          <form action={signOutAction}>
            <button role="menuitem" type="submit" className={item}>
              <LogOut className="size-4" aria-hidden />
              Sign out
            </button>
          </form>
        </div>
      </Popover>
    </div>
  );
}
