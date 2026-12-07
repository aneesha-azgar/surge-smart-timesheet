import { Lock } from "lucide-react";
import { ButtonLink } from "./ButtonLink";
import { Card } from "./Card";
import { EmptyState } from "./Feedback";

/** Rendered when the server-side permission check fails (HTTP-equivalent 403). */
export function AccessDenied({ area, audience = "project managers" }: { area: string; audience?: string }) {
  return (
    <Card>
      <EmptyState
        className="py-16"
        icon={<Lock className="size-5" />}
        title={`${area} is available to ${audience}`}
        description="Your account does not have access to this area. If you think this is wrong, contact your administrator."
        action={
          <ButtonLink href="/dashboard" variant="dark">
            Back to your dashboard
          </ButtonLink>
        }
      />
    </Card>
  );
}
