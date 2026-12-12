import Link from "next/link";
import { Building2, CalendarPlus, ShieldCheck, UserRoundPlus, UsersRound } from "lucide-react";
import type { PeopleDirectory } from "@/lib/queries/people";
import type { EmployeeWorkspace } from "@/lib/queries/views";
import { ROLE_LABEL } from "@/lib/domain/enums";
import { formatShortDate } from "@/lib/domain/dates";
import { firstName, pluralise } from "@/lib/domain/format";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Identity";
import { StatCard } from "@/components/ui/StatCard";
import { BarListCard } from "@/components/department/BarListCard";
import { ProjectSplitCard } from "@/components/employee/ProjectSplitCard";
import { WeekByDayCard } from "@/components/employee/WeekByDayCard";

const EXTRA_ROLES = ["project_manager", "department_head", "hr", "it_admin"] as const;

/** HR home (feature 2 context): the people directory at a glance, plus my own week. */
export function HrDashboard({ people, me }: { people: PeopleDirectory; me: EmployeeWorkspace }) {
  const everyone = people.people;
  const contractors = everyone.filter((p) => p.employmentType === "contract").length;
  const thisMonth = me.today.slice(0, 7); // "2026-12"
  const joined = everyone.filter((p) => p.joinedOn.startsWith(thisMonth));
  const withExtraRoles = everyone.filter((p) => p.roles.length > 1).length;

  const byDepartment = people.departments
    .map((d) => ({ label: d.name, value: everyone.filter((p) => p.departmentName === d.name).length }))
    .sort((a, b) => b.value - a.value);
  const byRole = EXTRA_ROLES.map((r) => ({ label: ROLE_LABEL[r], value: everyone.filter((p) => p.roles.includes(r)).length }));
  const recent = [...everyone].sort((a, b) => b.joinedOn.localeCompare(a.joinedOn)).slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome ${me.viewer.firstName}!`}
        description={`${pluralise(everyone.length, "person", "people")} across ${pluralise(people.departments.length, "department")}`}
        actions={
          people.canCreate ? (
            <Link href="/people" className={buttonClasses("primary", "md", "", { forLink: true })}>
              <UserRoundPlus className="size-4" aria-hidden />
              Add employee
            </Link>
          ) : undefined
        }
      />

      <section aria-label="People overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Employees"
          value={everyone.length}
          icon={<UsersRound className="size-4" />}
          detail={`${everyone.length - contractors} permanent · ${contractors} contract`}
        />
        <StatCard
          index={1}
          label="Departments"
          value={people.departments.length}
          icon={<Building2 className="size-4" />}
          detail={byDepartment[0] ? `Largest: ${byDepartment[0].label} (${byDepartment[0].value})` : "None yet"}
        />
        <StatCard
          index={2}
          label="Joined this month"
          value={joined.length}
          icon={<CalendarPlus className="size-4" />}
          detail={joined.length > 0 ? joined.map((p) => firstName(p.name)).join(", ") : "No one new yet"}
        />
        <StatCard
          index={3}
          label="With extra roles"
          value={withExtraRoles}
          icon={<ShieldCheck className="size-4" />}
          detail="Project managers, heads, HR, IT"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <BarListCard id="hr-departments-title" title="People by department" icon={<Building2 className="size-4" />} rows={byDepartment} />
        <BarListCard id="hr-roles-title" title="Roles" description="People can have more than one" icon={<ShieldCheck className="size-4" />} rows={byRole} />
        <Card aria-labelledby="hr-recent-title">
          <CardHeader
            id="hr-recent-title"
            icon={<UserRoundPlus className="size-4" />}
            title="Recently joined"
            action={
              <Link href="/people" className="text-sm font-medium text-link underline-offset-2 hover:underline">
                People
              </Link>
            }
          />
          <ul className="divide-y divide-border px-5 pb-2">
            {recent.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <Avatar name={p.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-heading">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.title} · {p.departmentName}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">{formatShortDate(p.joinedOn)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WeekByDayCard summary={me.summary} today={me.today} />
        <ProjectSplitCard rows={me.rows} projects={me.projects} />
      </div>
    </div>
  );
}