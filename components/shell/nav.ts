import {
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  Clock,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Settings,
  TreePalm,
  UsersRound,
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
const settings: NavItem = { href: "/settings", label: "Settings", icon: Settings };

/**
 * Navigation per role. Hiding items is a convenience only - every route and
 * Server Action checks permissions on the server as well.
 */
export function navFor(role: Role): NavSection[] {
  if (role === "project_manager") {
    return [
      { label: "Overview", items: [dashboard] },
      {
        label: "Management",
        items: [
          { href: "/approvals", label: "Approvals", icon: ClipboardCheck, badge: "approvals" },
          { href: "/team", label: "Team availability", icon: UsersRound },
          { href: "/reports", label: "Reports", icon: ChartColumn },
        ],
      },
      { label: "My work", items: [timesheet, suggestions, leave] },
      { label: "Account", items: [settings] },
    ];
  }
  return [
    { label: "Overview", items: [dashboard] },
    {
      label: "My work",
      items: [
        timesheet,
        suggestions,
        leave,
        { href: "/calendar", label: "Calendar", icon: CalendarDays },
        { href: "/projects", label: "Projects", icon: FolderKanban },
      ],
    },
    { label: "Account", items: [settings] },
  ];
}

export const ROLE_LABEL: Record<Role, string> = {
  employee: "Employee",
  project_manager: "Project manager",
};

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
  settings: "Settings",
};
