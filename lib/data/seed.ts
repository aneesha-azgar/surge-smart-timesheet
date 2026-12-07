import { weekDates } from "../domain/dates";
import type {
  ActivitySuggestion,
  AppNotification,
  AuditEvent,
  ConnectorAccessRequest,
  ConnectorGrant,
  Database,
  Department,
  Employee,
  LeaveEntitlement,
  LeaveRecord,
  Project,
  ProjectAssignment,
  ProjectRole,
  TimeEntry,
  UserAccount,
  WeeklyTimesheet,
} from "../domain/types";

/**
 * Deterministic demo data set.
 *
 * Every person, organisation and project below is fictional. The records
 * describe week 48 of 2026 (Mon 23 - Sun 29 Nov) as seen on Friday 27 Nov,
 * plus the previous week, which is waiting for manager review.
 *
 * Totals shown in the UI are always derived from these records - nothing on
 * the dashboards is a hard-coded number.
 */

export const CURRENT_WEEK = "2026-11-23";
export const PREVIOUS_WEEK = "2026-11-16";

const FULL_TIME = [480, 480, 480, 480, 480, 0, 0] as const;
const CONTRACT_MON_WED = [480, 480, 480, 0, 0, 0, 0] as const;

/** When the Sprint 01 records (departments, assignments, grants) were set up. */
const SETUP = "2026-10-01T09:00";

/* ------------------------------------------------------------------ */
/* Organisation                                                        */
/* ------------------------------------------------------------------ */

const departments: Department[] = [
  { id: "dep-engineering", name: "Engineering", headId: "emp-chamath" },
  { id: "dep-quality", name: "Quality", headId: "emp-chamath" },
  { id: "dep-delivery", name: "Delivery", headId: "emp-shalini" },
  { id: "dep-design", name: "Design", headId: "emp-shalini" },
  { id: "dep-operations", name: "Operations", headId: "emp-shalini" },
];

const employees: Employee[] = [
  {
    id: "emp-kavindi",
    name: "Kavindi Perera",
    email: "kavindi.perera@surge-global.example",
    title: "Software Engineer",
    departmentId: "dep-engineering",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2023-02-01",
    workPattern: FULL_TIME,
    managerId: "emp-ruwan",
  },
  {
    id: "emp-ruwan",
    name: "Ruwan Jayasinghe",
    email: "ruwan.jayasinghe@surge-global.example",
    title: "Project Manager",
    departmentId: "dep-delivery",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2019-06-03",
    workPattern: FULL_TIME,
    managerId: "emp-shalini",
  },
  {
    id: "emp-shalini",
    name: "Shalini De Mel",
    email: "shalini.demel@surge-global.example",
    title: "Senior Project Manager",
    departmentId: "dep-delivery",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2016-01-11",
    workPattern: FULL_TIME,
    managerId: null,
  },
  {
    id: "emp-dilan",
    name: "Dilan Wickramasinghe",
    email: "dilan.wickramasinghe@surge-global.example",
    title: "Senior Software Engineer",
    departmentId: "dep-engineering",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2018-08-20",
    workPattern: FULL_TIME,
    managerId: "emp-ruwan",
  },
  {
    id: "emp-ishara",
    name: "Ishara Fernando",
    email: "ishara.fernando@surge-global.example",
    title: "QA Engineer",
    departmentId: "dep-quality",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2021-03-15",
    workPattern: FULL_TIME,
    managerId: "emp-ruwan",
  },
  {
    id: "emp-tharindu",
    name: "Tharindu Silva",
    email: "tharindu.silva@surge-global.example",
    title: "Mobile Engineer",
    departmentId: "dep-engineering",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2022-07-04",
    workPattern: FULL_TIME,
    managerId: "emp-ruwan",
  },
  {
    id: "emp-amaya",
    name: "Amaya Gunawardena",
    email: "amaya.gunawardena@surge-global.example",
    title: "UI/UX Designer",
    departmentId: "dep-design",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2021-11-01",
    workPattern: FULL_TIME,
    managerId: "emp-shalini",
  },
  {
    id: "emp-sahan",
    name: "Sahan Rathnayake",
    email: "sahan.rathnayake@surge-global.example",
    title: "Data Engineer (Contract)",
    departmentId: "dep-engineering",
    employmentType: "contract",
    status: "active",
    joinedOn: "2026-06-01",
    workPattern: CONTRACT_MON_WED,
    managerId: "emp-ruwan",
  },
  // Sprint 01 personas. They have no project assignments and no direct
  // reports, so the Employee and Project Manager dashboards are unchanged.
  {
    id: "emp-chamath",
    name: "Chamath Wijesinghe",
    email: "chamath.wijesinghe@surge-global.example",
    title: "Head of Engineering",
    departmentId: "dep-engineering",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2015-04-06",
    workPattern: FULL_TIME,
    managerId: null,
  },
  {
    id: "emp-nadeesha",
    name: "Nadeesha Herath",
    email: "nadeesha.herath@surge-global.example",
    title: "HR Business Partner",
    departmentId: "dep-operations",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2020-09-14",
    workPattern: FULL_TIME,
    managerId: null,
  },
  {
    id: "emp-malsha",
    name: "Malsha Gunasekara",
    email: "malsha.gunasekara@surge-global.example",
    title: "IT Systems Administrator",
    departmentId: "dep-operations",
    employmentType: "permanent",
    status: "active",
    joinedOn: "2019-02-18",
    workPattern: FULL_TIME,
    managerId: null,
  },
];

const accounts: UserAccount[] = [
  { id: "acc-kavindi", employeeId: "emp-kavindi", roles: ["employee"] },
  { id: "acc-ruwan", employeeId: "emp-ruwan", roles: ["employee", "project_manager"] },
  { id: "acc-shalini", employeeId: "emp-shalini", roles: ["employee", "project_manager", "department_head"] },
  { id: "acc-dilan", employeeId: "emp-dilan", roles: ["employee"] },
  { id: "acc-ishara", employeeId: "emp-ishara", roles: ["employee"] },
  { id: "acc-tharindu", employeeId: "emp-tharindu", roles: ["employee"] },
  { id: "acc-amaya", employeeId: "emp-amaya", roles: ["employee"] },
  { id: "acc-sahan", employeeId: "emp-sahan", roles: ["employee"] },
  { id: "acc-chamath", employeeId: "emp-chamath", roles: ["employee", "department_head"] },
  { id: "acc-nadeesha", employeeId: "emp-nadeesha", roles: ["employee", "hr"] },
  { id: "acc-malsha", employeeId: "emp-malsha", roles: ["employee", "it_admin"] },
];

const projects: Project[] = [
  {
    id: "prj-atlas",
    code: "ATL",
    name: "Atlas Mobile Banking",
    client: "Northwind Bank",
    departmentId: "dep-engineering",
    managerId: "emp-ruwan",
    budgetHours: 2400,
    plannedToDateHours: 1520,
    historicalRecordedHours: 1290,
    colour: "#e91d27",
    isInternal: false,
  },
  {
    id: "prj-nova",
    code: "NOV",
    name: "Nova Retail Platform",
    client: "Meridian Retail",
    departmentId: "dep-engineering",
    managerId: "emp-ruwan",
    budgetHours: 1800,
    plannedToDateHours: 980,
    historicalRecordedHours: 702,
    colour: "#3b6ea8",
    isInternal: false,
  },
  {
    id: "prj-harbor",
    code: "HBR",
    name: "Harbor Analytics",
    client: "Harbor Logistics",
    departmentId: "dep-delivery",
    managerId: "emp-shalini",
    budgetHours: 900,
    plannedToDateHours: 610,
    historicalRecordedHours: 516,
    colour: "#2e8b6e",
    isInternal: false,
  },
  {
    id: "prj-internal",
    code: "INT",
    name: "Internal & Training",
    client: "Surge Global",
    departmentId: "dep-delivery",
    managerId: "emp-shalini",
    budgetHours: 1000,
    plannedToDateHours: 600,
    historicalRecordedHours: 642,
    colour: "#8a8a8a",
    isInternal: true,
  },
];

/* ------------------------------------------------------------------ */
/* Staffing (features 3 and 4)                                         */
/* ------------------------------------------------------------------ */

/** The head of the project's department made every assignment. */
function assign(
  id: string,
  employeeId: string,
  projectId: string,
  hoursPerWeek: number,
  projectRole: ProjectRole | null,
): ProjectAssignment {
  const departmentId = projects.find((p) => p.id === projectId)!.departmentId;
  const assignedBy = departments.find((d) => d.id === departmentId)!.headId!;
  return { id, employeeId, projectId, hoursPerWeek, projectRole, assignedBy, assignedAt: SETUP };
}

const assignments: ProjectAssignment[] = [
  assign("asg-01", "emp-kavindi", "prj-atlas", 24, "developer"),
  assign("asg-02", "emp-kavindi", "prj-harbor", 12, "developer"),
  assign("asg-03", "emp-kavindi", "prj-internal", 4, null),
  assign("asg-04", "emp-dilan", "prj-atlas", 36, "tech_lead"),
  assign("asg-05", "emp-dilan", "prj-internal", 4, null),
  assign("asg-06", "emp-ishara", "prj-atlas", 20, "qa_engineer"),
  assign("asg-07", "emp-ishara", "prj-nova", 16, "qa_engineer"),
  assign("asg-08", "emp-ishara", "prj-internal", 4, null),
  assign("asg-09", "emp-tharindu", "prj-atlas", 24, "developer"),
  assign("asg-10", "emp-tharindu", "prj-nova", 20, "developer"),
  assign("asg-11", "emp-tharindu", "prj-internal", 4, null),
  assign("asg-12", "emp-amaya", "prj-nova", 24, "designer"),
  assign("asg-13", "emp-amaya", "prj-harbor", 12, "designer"),
  assign("asg-14", "emp-amaya", "prj-internal", 4, null),
  assign("asg-15", "emp-sahan", "prj-nova", 24, "data_engineer"),
  // Project managers on their own projects: no project role.
  assign("asg-16", "emp-ruwan", "prj-atlas", 16, null),
  assign("asg-17", "emp-ruwan", "prj-nova", 16, null),
  assign("asg-18", "emp-ruwan", "prj-internal", 8, null),
  assign("asg-19", "emp-shalini", "prj-harbor", 16, null),
  assign("asg-20", "emp-shalini", "prj-internal", 24, null),
];

/* ------------------------------------------------------------------ */
/* Connector access (features 5 and 6)                                 */
/* ------------------------------------------------------------------ */

const accessRequests: ConnectorAccessRequest[] = [
  {
    id: "areq-01",
    employeeId: "emp-dilan",
    projectId: "prj-atlas",
    connector: "github",
    scope: "atlas-api",
    justification: "Dilan reviews and merges Atlas API pull requests every day.",
    status: "pending",
    requestedBy: "emp-ruwan",
    requestedAt: "2026-11-26T10:15",
    decidedBy: null,
    decidedAt: null,
    decisionNote: "",
  },
  {
    id: "areq-02",
    employeeId: "emp-amaya",
    projectId: "prj-harbor",
    connector: "jira",
    scope: "HBR",
    justification: "Amaya picks up Harbor design tickets and should see them as suggestions.",
    status: "pending",
    requestedBy: "emp-shalini",
    requestedAt: "2026-11-27T09:40",
    decidedBy: null,
    decidedAt: null,
    decisionNote: "",
  },
  {
    id: "areq-03",
    employeeId: "emp-kavindi",
    projectId: "prj-atlas",
    connector: "jira",
    scope: "ATL",
    justification: "Kavindi works on Atlas Jira issues every day.",
    status: "approved",
    requestedBy: "emp-ruwan",
    requestedAt: "2026-11-02T09:05",
    decidedBy: "emp-malsha",
    decidedAt: "2026-11-02T11:20",
    decisionNote: "",
  },
  {
    id: "areq-04",
    employeeId: "emp-sahan",
    projectId: "prj-nova",
    connector: "github",
    scope: "nova-data-pipelines",
    justification: "Sahan commits to the Nova data pipelines repository.",
    status: "rejected",
    requestedBy: "emp-ruwan",
    requestedAt: "2026-11-10T14:00",
    decidedBy: "emp-malsha",
    decidedAt: "2026-11-11T10:30",
    decisionNote: "Contractors get repository access through the client's GitHub organisation.",
  },
];

function grant(
  id: string,
  employeeId: string,
  connector: ConnectorGrant["connector"],
  scope: string,
  projectId: string | null,
  extra: Partial<ConnectorGrant> = {},
): ConnectorGrant {
  return {
    id,
    employeeId,
    connector,
    scope,
    projectId,
    requestId: null,
    status: "active",
    // IT grants access; nobody grants their own.
    grantedBy: employeeId === "emp-malsha" ? "emp-shalini" : "emp-malsha",
    grantedAt: SETUP,
    revokedAt: null,
    ...extra,
  };
}

/**
 * Every source that already produces suggestions in this data set has a
 * grant, so gating suggestions by grant (feature 6) keeps the demo intact.
 */
const grants: ConnectorGrant[] = [
  ...employees.map((e) => grant(`grt-${e.id.replace(/^emp-/, "")}-outlook`, e.id, "outlook", "", null)),
  grant("grt-kavindi-jira-atl", "emp-kavindi", "jira", "ATL", "prj-atlas", {
    requestId: "areq-03",
    grantedAt: "2026-11-02T11:20",
  }),
  grant("grt-kavindi-jira-hbr", "emp-kavindi", "jira", "HBR", "prj-harbor"),
  grant("grt-kavindi-github-mobile", "emp-kavindi", "github", "atlas-mobile", "prj-atlas"),
  grant("grt-kavindi-github-api", "emp-kavindi", "github", "atlas-api", "prj-atlas"),
];

const TASKS: Record<string, string[]> = {
  "prj-atlas": ["ATL-488 Account overview screen", "ATL-498 Card freeze API", "ATL-503 Push notification service"],
  "prj-nova": ["NOV-212 Inventory sync job", "NOV-219 Checkout performance", "NOV-224 Store locator"],
  "prj-harbor": ["HBR-68 Shipment ETA model", "HBR-71 Data pipeline review"],
  "prj-internal": ["Team meetings", "Learning & development"],
};

/** Rounds to the nearest 15 minutes. */
function quarter(minutes: number): number {
  return Math.round(minutes / 15) * 15;
}

/**
 * Generates a plausible, deterministic week of entries from project assignments.
 * `drift` nudges daily totals so not every day is identical.
 */
function generateWeek(employee: Employee, weekStart: string, drift: readonly number[]): TimeEntry[] {
  const mine = assignments.filter((a) => a.employeeId === employee.id);
  const entries: TimeEntry[] = [];
  const workingDays = weekDates(weekStart).filter((_, i) => employee.workPattern[i] > 0);
  workingDays.forEach((date, dayIdx) => {
    mine.forEach((allocation, allocIdx) => {
      const base = (allocation.hoursPerWeek * 60) / workingDays.length;
      const minutes = quarter(base + (drift[(dayIdx + allocIdx) % drift.length] ?? 0));
      if (minutes <= 0) return;
      const tasks = TASKS[allocation.projectId] ?? ["General work"];
      const label = tasks[(dayIdx + allocIdx) % tasks.length]!;
      entries.push({
        id: `ent-${employee.id.slice(4)}-${date.slice(5)}-${allocIdx}`,
        employeeId: employee.id,
        date,
        projectId: allocation.projectId,
        taskKey: /^[A-Z]+-\d+/.exec(label)?.[0] ?? null,
        taskLabel: label,
        minutes,
        note: "",
        origin: "manual",
        source: null,
        sourceSuggestionId: null,
      });
    });
  });
  return entries;
}

function entry(
  id: string,
  employeeId: string,
  date: string,
  projectId: string,
  taskLabel: string,
  minutes: number,
  extra: Partial<TimeEntry> = {},
): TimeEntry {
  return {
    id,
    employeeId,
    date,
    projectId,
    taskKey: /^[A-Z]+-\d+/.exec(taskLabel)?.[0] ?? null,
    taskLabel,
    minutes,
    note: "",
    origin: "manual",
    source: null,
    sourceSuggestionId: null,
    ...extra,
  };
}

function suggestion(s: Omit<ActivitySuggestion, "status" | "resultingEntryId" | "decidedAt" | "rejectionReason"> & Partial<ActivitySuggestion>): ActivitySuggestion {
  return { status: "pending", resultingEntryId: null, decidedAt: null, rejectionReason: null, ...s };
}

function buildEntries(): TimeEntry[] {
  const byId = Object.fromEntries(employees.map((e) => [e.id, e]));
  const previousWeek = [
    ...generateWeek(byId["emp-kavindi"]!, PREVIOUS_WEEK, [0, 15, -15, 30, 0]),
    ...generateWeek(byId["emp-dilan"]!, PREVIOUS_WEEK, [15, 0, 30, -15, 0]),
    ...generateWeek(byId["emp-ishara"]!, PREVIOUS_WEEK, [0, -15, 0, 15, -30]),
    ...generateWeek(byId["emp-tharindu"]!, PREVIOUS_WEEK, [30, 15, 0, 15, 30]),
    ...generateWeek(byId["emp-amaya"]!, PREVIOUS_WEEK, [0, 15, 0, -15, 0]),
    ...generateWeek(byId["emp-sahan"]!, PREVIOUS_WEEK, [0, 15, -15]),
    ...generateWeek(byId["emp-ruwan"]!, PREVIOUS_WEEK, [0, 0, 15, -15, 0]),
  ];

  const w = weekDates(CURRENT_WEEK);
  const [mon, tue, wed, thu] = [w[0]!, w[1]!, w[2]!, w[3]!];
  const kavindiCurrent: TimeEntry[] = [
    entry("ent-k-mon-1", "emp-kavindi", mon, "prj-atlas", "ATL-512 Hotfix: payment gateway timeout", 120, {
      origin: "suggestion",
      source: "jira",
      sourceSuggestionId: "sug-k-00",
      note: "Production incident while on leave - paged by on-call.",
    }),
    entry("ent-k-tue-1", "emp-kavindi", tue, "prj-atlas", "ATL-498 Card freeze API", 300),
    entry("ent-k-tue-2", "emp-kavindi", tue, "prj-harbor", "HBR-71 Data pipeline review", 120),
    entry("ent-k-tue-3", "emp-kavindi", tue, "prj-internal", "Engineering guild meeting", 60, {
      origin: "suggestion",
      source: "outlook",
      sourceSuggestionId: "sug-k-01",
    }),
    entry("ent-k-wed-1", "emp-kavindi", wed, "prj-atlas", "ATL-498 Card freeze API", 270),
    entry("ent-k-wed-2", "emp-kavindi", wed, "prj-harbor", "HBR-71 Data pipeline review", 180),
    entry("ent-k-wed-3", "emp-kavindi", wed, "prj-internal", "1:1 with Ruwan", 30, {
      origin: "suggestion",
      source: "outlook",
      sourceSuggestionId: "sug-k-02",
    }),
    entry("ent-k-thu-1", "emp-kavindi", thu, "prj-atlas", "ATL-498 Card freeze API - QA fixes", 180),
    entry("ent-k-thu-2", "emp-kavindi", thu, "prj-harbor", "HBR-74 Pipeline alerting", 120),
  ];

  const ruwanCurrent: TimeEntry[] = [mon, tue, wed, thu].flatMap((date, i) => [
    entry(`ent-r-${i}-1`, "emp-ruwan", date, "prj-atlas", "Atlas delivery management", 195),
    entry(`ent-r-${i}-2`, "emp-ruwan", date, "prj-nova", "Nova delivery management", 195),
    entry(`ent-r-${i}-3`, "emp-ruwan", date, "prj-internal", "Team meetings", 90),
  ]);

  const shaliniCurrent: TimeEntry[] = [mon, tue, wed, thu].flatMap((date, i) => [
    entry(`ent-s-${i}-1`, "emp-shalini", date, "prj-harbor", "Harbor delivery management", 180),
    entry(`ent-s-${i}-2`, "emp-shalini", date, "prj-internal", "Portfolio planning", 300),
  ]);

  return [...previousWeek, ...kavindiCurrent, ...ruwanCurrent, ...shaliniCurrent];
}

function buildSuggestions(): ActivitySuggestion[] {
  const w = weekDates(CURRENT_WEEK);
  const [mon, tue, wed, thu, fri] = [w[0]!, w[1]!, w[2]!, w[3]!, w[4]!];
  return [
    // Already reviewed by Kavindi earlier in the week
    suggestion({
      id: "sug-k-00",
      employeeId: "emp-kavindi",
      source: "jira",
      sourceRef: "ATL-512",
      title: "ATL-512 Payment gateway timeout",
      date: mon,
      start: "19:10",
      end: null,
      projectId: "prj-atlas",
      taskKey: "ATL-512",
      taskLabel: "ATL-512 Hotfix: payment gateway timeout",
      suggestedMinutes: null,
      durationBasis: "activity_signal",
      confidence: "medium",
      reason: "You resolved this production incident. Jira shows the status change, not how long the work took.",
      signals: ["Status changed: In Progress → Done at 9:10 PM", "Priority: Highest", "Assigned to you"],
      status: "edited",
      resultingEntryId: "ent-k-mon-1",
      decidedAt: `${tue}T09:05`,
    }),
    suggestion({
      id: "sug-k-01",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5521",
      title: "Engineering guild meeting",
      date: tue,
      start: "15:00",
      end: "16:00",
      projectId: "prj-internal",
      taskKey: null,
      taskLabel: "Engineering guild meeting",
      suggestedMinutes: 60,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A calendar meeting you accepted. Its start and end times provide the duration.",
      signals: ["You accepted the invitation", "3:00 PM – 4:00 PM", "Recurring monthly"],
      status: "accepted",
      resultingEntryId: "ent-k-tue-3",
      decidedAt: `${tue}T16:20`,
    }),
    suggestion({
      id: "sug-k-02",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5540",
      title: "1:1 with Ruwan",
      date: wed,
      start: "10:00",
      end: "10:30",
      projectId: "prj-internal",
      taskKey: null,
      taskLabel: "1:1 with Ruwan",
      suggestedMinutes: 30,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A calendar meeting you accepted. Its start and end times provide the duration.",
      signals: ["You accepted the invitation", "10:00 AM – 10:30 AM"],
      status: "accepted",
      resultingEntryId: "ent-k-wed-3",
      decidedAt: `${wed}T17:40`,
    }),
    suggestion({
      id: "sug-k-03",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5562",
      title: "Personal appointment",
      date: thu,
      start: "08:00",
      end: "09:00",
      projectId: null,
      taskKey: null,
      taskLabel: "Personal appointment",
      suggestedMinutes: 60,
      durationBasis: "calendar_event",
      confidence: "low",
      reason: "An event on your calendar during working hours. It may not be work.",
      signals: ["Marked private", "8:00 AM – 9:00 AM"],
      status: "rejected",
      decidedAt: `${thu}T09:12`,
      rejectionReason: "Not work",
    }),

    // Waiting for review
    suggestion({
      id: "sug-k-10",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5590",
      title: "Atlas sprint review & demo",
      date: thu,
      start: "14:00",
      end: "15:30",
      projectId: "prj-atlas",
      taskKey: null,
      taskLabel: "Atlas sprint review & demo",
      suggestedMinutes: 90,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A meeting you accepted. Its start and end times give the duration.",
      signals: ["Organiser: Ruwan Jayasinghe", "You accepted the invitation", "2:00 PM – 3:30 PM"],
    }),
    suggestion({
      id: "sug-k-11",
      employeeId: "emp-kavindi",
      source: "jira",
      sourceRef: "ATL-521",
      title: "ATL-521 Biometric login fallback",
      date: thu,
      start: "16:10",
      end: null,
      projectId: "prj-atlas",
      taskKey: "ATL-521",
      taskLabel: "ATL-521 Biometric login fallback",
      suggestedMinutes: null,
      durationBasis: "activity_signal",
      confidence: "medium",
      reason:
        "You moved this issue to In Review. Jira records that activity happened, not how long you worked - please enter your actual time.",
      signals: ["Status: In Progress → In Review at 4:10 PM", "2 comments added", "Assigned to you"],
    }),
    suggestion({
      id: "sug-k-12",
      employeeId: "emp-kavindi",
      source: "github",
      sourceRef: "atlas-mobile · 4 commits",
      title: "4 commits to atlas-mobile",
      date: thu,
      start: "11:02",
      end: "17:45",
      projectId: "prj-atlas",
      taskKey: "ATL-521",
      taskLabel: "ATL-521 Biometric login fallback",
      suggestedMinutes: null,
      durationBasis: "activity_signal",
      confidence: "low",
      reason:
        "Commits on a branch named after ATL-521. Commit times show when code was pushed, not working time, and this may describe the same work as the Jira suggestion.",
      signals: [
        "Branch: feature/ATL-521-biometric-fallback",
        "First commit 11:02 AM, last 5:45 PM",
        "Only commit metadata is read - never code or diffs",
      ],
    }),
    suggestion({
      id: "sug-k-13",
      employeeId: "emp-kavindi",
      source: "github",
      sourceRef: "atlas-api#214",
      title: "Reviewed pull request atlas-api#214",
      date: wed,
      start: "15:20",
      end: null,
      projectId: "prj-atlas",
      taskKey: "ATL-498",
      taskLabel: "ATL-498 Card freeze API - code review",
      suggestedMinutes: null,
      durationBasis: "activity_signal",
      confidence: "low",
      reason: "You approved a pull request linked to ATL-498. You already logged ATL-498 time on this day.",
      signals: ["Review submitted 3:20 PM", "PR title references ATL-498"],
    }),
    suggestion({
      id: "sug-k-14",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5603",
      title: "Weekly team sync",
      date: fri,
      start: "09:00",
      end: "09:30",
      projectId: "prj-internal",
      taskKey: null,
      taskLabel: "Weekly team sync",
      suggestedMinutes: 30,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A recurring meeting you accepted. Its start and end times give the duration.",
      signals: ["Recurring weekly", "You accepted the invitation", "9:00 AM – 9:30 AM"],
    }),
    suggestion({
      id: "sug-k-15",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5611",
      title: "Harbor data model walkthrough",
      date: fri,
      start: "10:00",
      end: "11:00",
      projectId: "prj-harbor",
      taskKey: null,
      taskLabel: "Harbor data model walkthrough",
      suggestedMinutes: 60,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A meeting you accepted. The project was matched from the meeting's Harbor Analytics category.",
      signals: ["Organiser: Shalini De Mel", "Category: Harbor Analytics", "10:00 AM – 11:00 AM"],
    }),
    suggestion({
      id: "sug-k-16",
      employeeId: "emp-kavindi",
      source: "jira",
      sourceRef: "HBR-77",
      title: "HBR-77 Export dashboard to CSV",
      date: fri,
      start: "11:40",
      end: null,
      projectId: "prj-harbor",
      taskKey: "HBR-77",
      taskLabel: "HBR-77 Export dashboard to CSV",
      suggestedMinutes: null,
      durationBasis: "activity_signal",
      confidence: "medium",
      reason: "You started this issue today. Enter the time you actually spent on it.",
      signals: ["Status: To Do → In Progress at 11:40 AM", "Sub-task created"],
    }),
    suggestion({
      id: "sug-k-17",
      employeeId: "emp-kavindi",
      source: "outlook",
      sourceRef: "evt-5620",
      title: "Lunch & Learn: Secure coding practices",
      date: fri,
      start: "12:30",
      end: "13:30",
      projectId: "prj-internal",
      taskKey: null,
      taskLabel: "Lunch & Learn: Secure coding practices",
      suggestedMinutes: 60,
      durationBasis: "calendar_event",
      confidence: "low",
      reason: "An optional invitation you marked Tentative. Confirm whether you attended before adding it.",
      signals: ["Response: Tentative", "Optional attendee", "12:30 PM – 1:30 PM"],
    }),

    // Ruwan's own suggestions (managers record their own time too)
    suggestion({
      id: "sug-r-10",
      employeeId: "emp-ruwan",
      source: "outlook",
      sourceRef: "evt-5590",
      title: "Atlas sprint review & demo",
      date: thu,
      start: "14:00",
      end: "15:30",
      projectId: "prj-atlas",
      taskKey: null,
      taskLabel: "Atlas sprint review & demo",
      suggestedMinutes: 90,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A meeting you organised. Its start and end times give the duration.",
      signals: ["You are the organiser", "2:00 PM – 3:30 PM"],
    }),
    suggestion({
      id: "sug-r-11",
      employeeId: "emp-ruwan",
      source: "outlook",
      sourceRef: "evt-5631",
      title: "Nova steering committee",
      date: fri,
      start: "11:00",
      end: "12:00",
      projectId: "prj-nova",
      taskKey: null,
      taskLabel: "Nova steering committee",
      suggestedMinutes: 60,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A meeting you accepted. Its start and end times give the duration.",
      signals: ["Client: Meridian Retail", "11:00 AM – 12:00 PM"],
    }),
    suggestion({
      id: "sug-s-10",
      employeeId: "emp-shalini",
      source: "outlook",
      sourceRef: "evt-5611",
      title: "Harbor data model walkthrough",
      date: fri,
      start: "10:00",
      end: "11:00",
      projectId: "prj-harbor",
      taskKey: null,
      taskLabel: "Harbor data model walkthrough",
      suggestedMinutes: 60,
      durationBasis: "calendar_event",
      confidence: "high",
      reason: "A meeting you organised. Its start and end times give the duration.",
      signals: ["You are the organiser", "10:00 AM – 11:00 AM"],
    }),
  ];
}

function review(projectId: string, status: "pending" | "approved", reviewerId: string | null, decidedAt: string | null) {
  return { projectId, status, reviewerId, note: "", decidedAt };
}

function buildTimesheets(): WeeklyTimesheet[] {
  const ts = (
    employeeId: string,
    weekStart: string,
    status: WeeklyTimesheet["status"],
    submittedAt: string | null,
    projectReviews: WeeklyTimesheet["projectReviews"],
  ): WeeklyTimesheet => ({
    id: `ts-${employeeId.slice(4)}-${weekStart}`,
    employeeId,
    weekStart,
    status,
    submittedAt,
    employeeNote: "",
    projectReviews,
  });

  return [
    ts("emp-kavindi", PREVIOUS_WEEK, "approved", "2026-11-20T17:40", [
      review("prj-atlas", "approved", "emp-ruwan", "2026-11-23T10:15"),
      review("prj-harbor", "approved", "emp-shalini", "2026-11-23T11:02"),
      review("prj-internal", "approved", "emp-shalini", "2026-11-23T11:02"),
    ]),
    ts("emp-dilan", PREVIOUS_WEEK, "submitted", "2026-11-20T18:05", [
      review("prj-atlas", "pending", null, null),
      review("prj-internal", "approved", "emp-shalini", "2026-11-23T11:10"),
    ]),
    ts("emp-ishara", PREVIOUS_WEEK, "submitted", "2026-11-23T09:15", [
      review("prj-atlas", "pending", null, null),
      review("prj-nova", "pending", null, null),
      review("prj-internal", "approved", "emp-shalini", "2026-11-23T11:12"),
    ]),
    ts("emp-tharindu", PREVIOUS_WEEK, "submitted", "2026-11-20T16:50", [
      review("prj-atlas", "pending", null, null),
      review("prj-nova", "pending", null, null),
      review("prj-internal", "approved", "emp-shalini", "2026-11-23T11:14"),
    ]),
    ts("emp-amaya", PREVIOUS_WEEK, "submitted", "2026-11-20T17:25", [
      review("prj-nova", "pending", null, null),
      review("prj-harbor", "approved", "emp-shalini", "2026-11-23T11:20"),
      review("prj-internal", "approved", "emp-shalini", "2026-11-23T11:20"),
    ]),
    ts("emp-sahan", PREVIOUS_WEEK, "draft", null, []),
    ts("emp-ruwan", PREVIOUS_WEEK, "approved", "2026-11-20T18:30", [
      review("prj-atlas", "approved", "emp-shalini", "2026-11-23T11:30"),
      review("prj-nova", "approved", "emp-shalini", "2026-11-23T11:30"),
      review("prj-internal", "approved", "emp-shalini", "2026-11-23T11:30"),
    ]),
    ts("emp-kavindi", CURRENT_WEEK, "draft", null, []),
    ts("emp-ruwan", CURRENT_WEEK, "draft", null, []),
    ts("emp-shalini", CURRENT_WEEK, "draft", null, []),
  ];
}

function leave(
  id: string,
  employeeId: string,
  type: LeaveRecord["type"],
  startDate: string,
  endDate: string,
  status: LeaveRecord["status"],
  extra: Partial<LeaveRecord> = {},
): LeaveRecord {
  return {
    id,
    employeeId,
    type,
    startDate,
    endDate,
    portion: "full",
    status,
    reason: "",
    requestedAt: "2026-11-01T09:00",
    decidedBy: null,
    decidedAt: null,
    decisionNote: "",
    ...extra,
  };
}

const leaveRecords: LeaveRecord[] = [
  // Kavindi
  leave("lv-k-01", "emp-kavindi", "casual", "2026-04-17", "2026-04-17", "approved", { decidedBy: "emp-ruwan", decidedAt: "2026-04-10T10:00" }),
  leave("lv-k-02", "emp-kavindi", "sick", "2026-06-03", "2026-06-03", "approved", { decidedBy: "emp-ruwan", decidedAt: "2026-06-04T09:00" }),
  leave("lv-k-03", "emp-kavindi", "annual", "2026-08-10", "2026-08-12", "approved", { decidedBy: "emp-ruwan", decidedAt: "2026-07-20T11:00" }),
  leave("lv-k-04", "emp-kavindi", "casual", "2026-10-09", "2026-10-09", "approved", { portion: "pm", decidedBy: "emp-ruwan", decidedAt: "2026-10-05T15:00" }),
  leave("lv-k-05", "emp-kavindi", "casual", "2026-11-23", "2026-11-23", "approved", {
    reason: "Family commitment",
    requestedAt: "2026-11-18T09:30",
    decidedBy: "emp-ruwan",
    decidedAt: "2026-11-18T14:05",
  }),
  leave("lv-k-06", "emp-kavindi", "annual", "2026-12-24", "2026-12-25", "approved", {
    reason: "Christmas with family",
    requestedAt: "2026-11-10T10:00",
    decidedBy: "emp-ruwan",
    decidedAt: "2026-11-11T09:20",
  }),
  leave("lv-k-07", "emp-kavindi", "annual", "2026-12-14", "2026-12-14", "pending", {
    reason: "Personal errand",
    requestedAt: "2026-11-25T08:45",
  }),
  // Team
  leave("lv-d-01", "emp-dilan", "annual", "2026-12-03", "2026-12-04", "approved", {
    requestedAt: "2026-11-12T10:00",
    decidedBy: "emp-ruwan",
    decidedAt: "2026-11-13T09:00",
  }),
  leave("lv-i-01", "emp-ishara", "sick", "2026-11-25", "2026-11-25", "approved", {
    requestedAt: "2026-11-25T07:40",
    decidedBy: "emp-ruwan",
    decidedAt: "2026-11-25T09:10",
  }),
  leave("lv-i-02", "emp-ishara", "annual", "2026-12-07", "2026-12-09", "pending", {
    reason: "Travelling to Kandy for a family wedding",
    requestedAt: "2026-11-24T11:20",
  }),
  leave("lv-t-01", "emp-tharindu", "casual", "2026-12-01", "2026-12-01", "pending", {
    portion: "pm",
    reason: "University convocation",
    requestedAt: "2026-11-26T16:05",
  }),
  leave("lv-a-01", "emp-amaya", "annual", "2026-11-27", "2026-11-27", "approved", {
    requestedAt: "2026-11-16T10:00",
    decidedBy: "emp-shalini",
    decidedAt: "2026-11-16T15:00",
  }),
  leave("lv-r-01", "emp-ruwan", "annual", "2026-12-21", "2026-12-23", "approved", {
    requestedAt: "2026-11-05T10:00",
    decidedBy: "emp-shalini",
    decidedAt: "2026-11-06T10:00",
  }),
];

const entitlements: LeaveEntitlement[] = employees.flatMap((e) => [
  { employeeId: e.id, type: "annual" as const, days: e.employmentType === "contract" ? 7 : 14 },
  { employeeId: e.id, type: "casual" as const, days: 7 },
  { employeeId: e.id, type: "sick" as const, days: 7 },
]);

const notifications: AppNotification[] = [
  {
    id: "ntf-1",
    employeeId: "emp-kavindi",
    createdAt: "2026-11-27T09:00",
    title: "Timesheet due today",
    body: "Submit your week (23 – 29 Nov) by Fri 27 Nov, 6:00 PM.",
    href: "/dashboard#weekly-timesheet",
    read: false,
  },
  {
    id: "ntf-2",
    employeeId: "emp-kavindi",
    createdAt: "2026-11-23T11:02",
    title: "Timesheet approved",
    body: "16 – 22 Nov was approved for all projects. HR final review pending.",
    href: "/timesheets",
    read: false,
  },
  {
    id: "ntf-3",
    employeeId: "emp-kavindi",
    createdAt: "2026-11-18T14:05",
    title: "Leave approved",
    body: "Casual leave on Mon 23 Nov was approved by Ruwan Jayasinghe.",
    href: "/leave",
    read: true,
  },
  {
    id: "ntf-4",
    employeeId: "emp-ruwan",
    createdAt: "2026-11-26T16:05",
    title: "Leave request",
    body: "Tharindu Silva requested casual leave for Tue 1 Dec (afternoon).",
    href: "/approvals",
    read: false,
  },
  {
    id: "ntf-5",
    employeeId: "emp-ruwan",
    createdAt: "2026-11-25T08:45",
    title: "Leave request",
    body: "Kavindi Perera requested annual leave for Mon 14 Dec.",
    href: "/approvals",
    read: false,
  },
  {
    id: "ntf-6",
    employeeId: "emp-ruwan",
    createdAt: "2026-11-24T11:20",
    title: "Leave request",
    body: "Ishara Fernando requested annual leave for 7 – 9 Dec.",
    href: "/approvals",
    read: true,
  },
  {
    id: "ntf-7",
    employeeId: "emp-shalini",
    createdAt: "2026-11-20T17:25",
    title: "Timesheet submitted",
    body: "Amaya Gunawardena submitted 16 – 22 Nov.",
    href: "/approvals",
    read: true,
  },
];

const audit: AuditEvent[] = [
  {
    id: "aud-1",
    at: "2026-11-23T10:15",
    actorEmployeeId: "emp-ruwan",
    action: "timesheet.approved",
    subjectType: "timesheet",
    subjectId: `ts-kavindi-${PREVIOUS_WEEK}`,
    summary: "Approved Atlas Mobile Banking hours for Kavindi Perera (16 – 22 Nov).",
  },
  {
    id: "aud-2",
    at: "2026-11-25T09:10",
    actorEmployeeId: "emp-ruwan",
    action: "leave.approved",
    subjectType: "leave",
    subjectId: "lv-i-01",
    summary: "Approved leave for Ishara Fernando on Wed 25 Nov.",
  },
];

export function createSeedDatabase(): Database {
  // structuredClone guarantees each store gets an independent copy.
  return structuredClone({
    departments,
    employees,
    accounts,
    projects,
    assignments,
    accessRequests,
    grants,
    suggestions: buildSuggestions(),
    entries: buildEntries(),
    timesheets: buildTimesheets(),
    leave: leaveRecords,
    entitlements,
    notifications,
    audit,
    preferences: employees.map((e) => ({
      employeeId: e.id,
      enabledSources: { outlook: true, jira: true, github: true },
    })),
    workflow: {
      hrFinalReview: true,
      submissionDeadline: { weekday: 4, time: "18:00" },
    },
    sequence: 1000,
  });
}

/** One persona per role, so every workstream can test with the demo sign-ins. */
export const DEMO_PERSONA_ACCOUNT_IDS = [
  "acc-kavindi",
  "acc-ruwan",
  "acc-shalini",
  "acc-chamath",
  "acc-nadeesha",
  "acc-malsha",
] as const;

/** Shown on /demo. lib/auth/demo-credentials.ts only stores its scrypt hashes. */
export const DEMO_PASSWORD = "surge-demo-2026";
