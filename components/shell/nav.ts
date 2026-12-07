import {
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  Clock,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Settings,
  TreePalm,
  UserRoundPlus,
  UsersRound,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/domain/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "suggestions" | "approvals";
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

const dashboard: NavItem = { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard };
const timesheet: NavItem = { href: "/timesheets", label: "Timesheet", icon: Clock };
const suggestions: NavItem = { href: "/suggestions", label: "Suggested activities", icon: ListChecks, badge: "suggestions" };
const leave: NavItem = { href: "/leave", label: "Leave", icon: TreePalm };
const calendar: NavItem = { href: "/calendar", label: "Calendar", icon: CalendarDays };
const projects: NavItem = { href: "/projects", label: "Projects", icon: FolderKanban };
const settings: NavItem = { href: "/settings", label: "Settings", icon: Settings };
const approvals: NavItem = { href: "/approvals", label: "Approvals", icon: ClipboardCheck, badge: "approvals" };
const team: NavItem = { href: "/team", label: "Team availability", icon: UsersRound };
const reports: NavItem = { href: "/reports", label: "Reports", icon: ChartColumn };
const staffing: NavItem = { href: "/staffing", label: "Staffing", icon: Workflow };
const people: NavItem = { href: "/people", label: "People", icon: UserRoundPlus };
const accessRequests: NavItem = { href: "/access-requests", label: "Access requests", icon: KeyRound };

/**
 * Navigation for a set of roles. Each role adds its section; an item shared
 * by two roles appears once, in the first section that lists it.
 *
 * Hiding items is a convenience only - every route and Server Action checks
 * permissions on the server as well.
 */
export function navFor(roles: readonly Role[]): NavSection[] {
  const has = (role: Role) => roles.includes(role);
  const candidates: NavSection[] = [{ label: "Overview", items: [dashboard] }];

  if (has("project_manager")) {
    candidates.push({ label: "Management", items: [approvals, team, reports, staffing, accessRequests] });
  }
  if (has("department_head")) {
    candidates.push({ label: "Department", items: [staffing, approvals] });
  }
  if (has("hr")) candidates.push({ label: "HR", items: [people] });
  if (has("it_admin")) candidates.push({ label: "IT", items: [accessRequests] });

  candidates.push({
    label: "My work",
    items: has("project_manager") ? [timesheet, suggestions, leave] : [timesheet, suggestions, leave, calendar, projects],
  });
  candidates.push({ label: "Account", items: [settings] });

  const seen = new Set<string>();
  return candidates
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => (seen.has(item.href) ? false : (seen.add(item.href), true))),
    }))
    .filter((section) => section.items.length > 0);
}

/** Page titles for the breadcrumb, keyed by first path segment. */
export const PAGE_TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  timesheets: "Timesheet",
  suggestions: "Suggested activities",
  leave: "Leave",
  calendar: "Calendar",
  projects: "Projects",
  approvals: "Approvals",
  team: "Team availability",
  reports: "Reports",
  staffing: "Staffing",
  people: "People",
  "access-requests": "Access requests",
  settings: "Settings",
};
