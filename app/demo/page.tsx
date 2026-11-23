import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, FlaskConical, ShieldCheck } from "lucide-react";
import { createSeedDatabase, DEMO_PERSONA_ACCOUNT_IDS } from "@/lib/data/seed";
import { isDemoModeEnabled } from "@/lib/auth/session";
import { chooseDemoPersonaAction } from "@/lib/server/actions";
import { Avatar } from "@/components/ui/identity";
import { BrandMark } from "@/components/shell/app-sidebar";
import { ROLE_LABEL } from "@/components/shell/nav";

export const metadata: Metadata = { title: "Demo access" };

const PERSONA_NOTES: Record<string, string> = {
  "acc-kavindi": "Reviews suggested activities, logs time and submits the week. Works on Atlas and Harbor.",
  "acc-ruwan": "Manages Atlas Mobile Banking and Nova Retail Platform. Approves time and leave for the team.",
  "acc-shalini": "Manages Harbor Analytics and Internal. Reviews the Harbor part of shared timesheets.",
};

/**
 * Demo-only persona picker. This is NOT authentication: it exists so the
 * dashboards can be demonstrated before the identity provider is connected.
 * The selected persona's role comes from the server-side account record.
 */
export default function DemoAccessPage() {
  if (!isDemoModeEnabled()) notFound();
  const db = createSeedDatabase();
  const personas = DEMO_PERSONA_ACCOUNT_IDS.map((id) => {
    const account = db.accounts.find((a) => a.id === id)!;
    const employee = db.employees.find((e) => e.id === account.employeeId)!;
    return { id, account, employee };
  });

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-xl animate-enter">
        <BrandMark />
        <div className="mt-8 flex items-center gap-2 rounded-pill bg-warning-tint px-3 py-1.5 text-sm text-warning w-fit">
          <FlaskConical className="size-4" aria-hidden />
          <span className="font-medium">Demo access - sample data only</span>
        </div>
        <h1 className="mt-4 font-heading text-page font-semibold text-ink">Choose a demo persona</h1>
        <p className="mt-2 text-base text-text-body">
          Explore the Employee and Project Manager home dashboards with realistic sample records. In production this
          screen is replaced by Microsoft 365 sign-in.
        </p>

        <ul className="mt-8 flex flex-col gap-3">
          {personas.map(({ id, account, employee }, index) => (
            <li key={id} className="animate-enter" style={{ animationDelay: `${80 + index * 60}ms` }}>
              <form action={chooseDemoPersonaAction}>
                <input type="hidden" name="accountId" value={id} />
                <button
                  type="submit"
                  className="group flex w-full items-center gap-4 rounded-card border border-hairline bg-surface p-4 text-left transition-[border-color,box-shadow] duration-200 hover:border-ink/30 hover:shadow-sm"
                >
                  <Avatar name={employee.name} size="lg" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-heading text-base font-semibold text-ink">{employee.name}</span>
                      <span className="rounded-pill bg-tint px-2 py-0.5 text-xs font-medium text-ink-soft">
                        {ROLE_LABEL[account.role]}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-ink-soft">{employee.title}</span>
                    <span className="mt-1 block text-sm text-text-body">{PERSONA_NOTES[id]}</span>
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-ink-soft transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                  <span className="sr-only">Continue as {employee.name}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex gap-3 rounded-card border border-hairline bg-surface-subtle p-4 text-sm text-ink-soft">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Choosing a persona is a demo convenience, not authorisation. Roles and project access are resolved on the
            server from each account record, and every action is re-checked there.
          </p>
        </div>
      </div>
    </main>
  );
}
