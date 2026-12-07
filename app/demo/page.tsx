import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FlaskConical, KeyRound, ShieldCheck } from "lucide-react";
import { createSeedDatabase, DEMO_PASSWORD, DEMO_PERSONA_ACCOUNT_IDS } from "@/lib/data/seed";
import { isDemoModeEnabled } from "@/lib/auth/demo-mode";
import { chooseDemoPersonaAction } from "@/lib/server/auth-actions";
import { Avatar } from "@/components/ui/Identity";
import { BrandMark } from "@/components/shell/AppSidebar";
import { describeRoles } from "@/lib/domain/enums";

export const metadata: Metadata = { title: "Demo access" };

const PERSONA_NOTES: Record<string, string> = {
  "acc-kavindi": "Reviews suggested activities, logs time and submits the week. Works on Atlas and Harbor.",
  "acc-ruwan": "Manages Atlas Mobile Banking and Nova Retail Platform. Approves time and leave for the team.",
  "acc-shalini":
    "Manages Harbor Analytics and Internal, and heads the Delivery, Design and Operations departments. Shows how several roles combine.",
  "acc-chamath": "Heads Engineering and Quality. Staffs the Atlas and Nova projects and will approve department timesheets.",
  "acc-nadeesha": "HR. Maintains employee profiles and roles.",
  "acc-malsha": "IT admin. Approves or rejects requests to connect people to Outlook, Jira and GitHub.",
};

/**
 * Demo-only persona picker: choosing a persona signs in through Auth.js
 * without a password, so the dashboards can be demonstrated quickly. The
 * persona's role comes from the server-side account record.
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
    <main className="surge-app flex min-h-dvh flex-col items-center justify-center bg-card px-4 py-12">
      <div className="w-full max-w-xl animate-enter">
        <BrandMark />
        <div className="mt-8 flex items-center gap-2 rounded-pill bg-warning-tint px-3 py-1.5 text-sm text-warning w-fit">
          <FlaskConical className="size-4" aria-hidden />
          <span className="font-medium">Demo access - sample data only</span>
        </div>
        <h1 className="mt-4 font-display text-display-sm font-semibold text-heading">Choose a demo persona</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Explore the workspace as each role, with realistic sample records. In production this screen is replaced by
          the{" "}
          <Link href="/login" className="font-medium text-link underline-offset-4 hover:underline">
            Microsoft 365 sign-in page
          </Link>
          .
        </p>

        <ul className="mt-8 flex flex-col gap-3">
          {personas.map(({ id, account, employee }, index) => (
            <li key={id} className="animate-enter" style={{ animationDelay: `${80 + index * 60}ms` }}>
              <form action={chooseDemoPersonaAction}>
                <input type="hidden" name="accountId" value={id} />
                <button
                  type="submit"
                  className="group flex w-full items-center gap-4 rounded-card border border-border bg-card p-4 text-left transition-[border-color,box-shadow] duration-200 hover:border-foreground/30 hover:shadow-card"
                >
                  <Avatar name={employee.name} size="lg" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-display text-base font-semibold text-heading">{employee.name}</span>
                      <span className="rounded-pill bg-accent px-2 py-0.5 text-xs font-medium text-foreground">
                        {describeRoles(account.roles)}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-foreground">{employee.title}</span>
                    <span className="block text-sm break-all text-foreground">{employee.email}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{PERSONA_NOTES[id]}</span>
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                  <span className="sr-only">Continue as {employee.name}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex gap-3 rounded-card border border-border bg-muted p-4 text-sm text-foreground">
          <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            To try the email form on the{" "}
            <Link href="/login" className="font-medium text-link underline-offset-4 hover:underline">
              sign-in page
            </Link>
            , use any email above with the demo password <code className="font-semibold">{DEMO_PASSWORD}</code>.
          </p>
        </div>

        <div className="mt-3 flex gap-3 rounded-card border border-border bg-muted p-4 text-sm text-foreground">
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
