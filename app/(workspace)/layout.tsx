import { Suspense } from "react";
import { getHeader } from "@/lib/server/dal/workspace";
import { AppShell } from "@/components/shell/AppShell";
import { ShellSkeleton } from "@/components/shell/ShellSkeleton";
import { ToastProvider } from "@/components/ui/Toast";

/**
 * Authenticated workspace shared by the Employee and Project Manager
 * dashboards. The session is read inside a Suspense boundary (required by
 * Cache Components), so the static skeleton is served instantly.
 */
export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  // `surge-app` scopes the dashboard base styles (app/styles/dashboard.css),
  // so shared pages such as /login keep their own styling.
  return (
    <div className="surge-app flex flex-1 flex-col">
      <ToastProvider>
        <Suspense fallback={<ShellSkeleton />}>
          <Workspace>{children}</Workspace>
        </Suspense>
      </ToastProvider>
    </div>
  );
}

async function Workspace({ children }: { children: React.ReactNode }) {
  const header = await getHeader();
  // Keyed by person so no client state carries over when the persona changes.
  return (
    <AppShell key={header.viewer.name} header={header}>
      {children}
    </AppShell>
  );
}
