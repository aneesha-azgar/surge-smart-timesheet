"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FlaskConical, X } from "lucide-react";
import type { HeaderData } from "@/lib/queries/views";
import { formatShortDate } from "@/lib/domain/dates";
import { cn } from "@/components/ui/cn";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";

const STORAGE_KEY = "surge.sidebar";

/** Sidebar preference lives in localStorage; the server render assumes expanded. */
function useCollapsedPreference(): [boolean, (value: boolean) => void] {
  const collapsed = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      return () => window.removeEventListener("storage", onChange);
    },
    () => {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === "collapsed";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const set = (value: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "collapsed" : "expanded");
    } catch {
      /* storage unavailable - preference is simply not remembered */
    }
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
  };
  return [collapsed, set];
}

export function AppShell({ header, children }: { header: HeaderData; children: ReactNode }) {
  const [collapsed, setCollapsed] = useCollapsedPreference();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (drawerOpen && !drawer.open) drawer.showModal();
    if (!drawerOpen && drawer.open) drawer.close();
  }, [drawerOpen]);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-control bg-panel px-4 py-2 text-panel-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>
      {header.isDemo && <DemoBanner today={header.today} />}

      <div className="flex flex-1">
        {/* Tablet rail: always icon-only */}
        <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 bg-panel md:block lg:hidden">
          <AppSidebar header={header} collapsed variant="rail" />
        </aside>
        {/* Desktop sidebar: collapsible */}
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 overflow-hidden bg-panel transition-[width] duration-200 ease-[var(--ease-out-soft)] lg:block",
            collapsed ? "w-[72px]" : "w-64",
          )}
        >
          <AppSidebar
            header={header}
            collapsed={collapsed}
            onToggleCollapsed={() => setCollapsed(!collapsed)}
            variant="rail"
          />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader header={header} onOpenMenu={() => setDrawerOpen(true)} />
          <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 focus:outline-none md:px-6 lg:px-9 lg:py-8">
            <div className="mx-auto w-full max-w-[1320px]">{children}</div>
          </main>
        </div>
      </div>

      {/* Mobile drawer */}
      <dialog
        ref={drawerRef}
        aria-label="Navigation"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDrawerOpen(false);
        }}
        className="surge-drawer m-0 h-dvh max-h-dvh w-[min(18rem,85vw)] max-w-none bg-panel p-0 md:hidden"
      >
        <div className="surge-on-panel relative h-full">
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="absolute top-4 right-3 z-10 inline-flex size-8 items-center justify-center rounded-control text-panel-muted hover:bg-panel-foreground/10 hover:text-panel-foreground"
            aria-label="Close navigation"
          >
            <X className="size-4" aria-hidden />
          </button>
          <AppSidebar header={header} collapsed={false} variant="drawer" onNavigate={() => setDrawerOpen(false)} />
        </div>
      </dialog>
    </div>
  );
}

function DemoBanner({ today }: { today: string }) {
  return (
    <div className="flex items-center justify-center gap-2 border-b border-warning/20 bg-warning-tint px-4 py-1.5 text-center text-xs text-warning">
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      <p>
        <span className="font-medium">Demo environment</span>
        <span>
          {" "}
          · Sample data · Simulated date {formatShortDate(today)} 2026 · Outlook, Jira and GitHub activity is simulated
        </span>
      </p>
    </div>
  );
}
