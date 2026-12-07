import type { ReactNode } from "react";
import { Construction } from "lucide-react";
import { Callout } from "@/components/ui/Feedback";

/**
 * Marks a Sprint 01 screen whose write flows are still being built, so
 * demo viewers know what is real. Remove it when the feature is done.
 */
export function FeatureInProgress({ feature, children }: { feature: string; children: ReactNode }) {
  return (
    <Callout tone="info" icon={<Construction className="size-4" />} title={`Coming in Sprint 01: ${feature}`}>
      {children}
    </Callout>
  );
}
