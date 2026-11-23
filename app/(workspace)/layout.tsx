import { Suspense } from "react";
import { getHeader } from "@/lib/server/dal";
import { AppShell } from "@/components/shell/app-shell";
import { ShellSkeleton } from "@/components/shell/shell-skeleton";
import { ToastProvider } from "@/components/ui/toast";

/**
 * Authenticated workspace shared by the Employee and Project Manager
 * dashboards. The session is read inside a Suspense boundary (required by
 * Cache Components), so the static skeleton is served instantly.
 */
export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <Suspense fallback={<ShellSkeleton />}>
        <Workspace>{children}</Workspace>
      </Suspense>
    </ToastProvider>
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
