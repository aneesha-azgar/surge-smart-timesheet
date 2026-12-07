import type { Project, ProjectAssignment, TimeEntry } from "./types";

export type ProgressState = "on_track" | "below_plan" | "above_plan";

export interface ProjectProgress {
  projectId: string;
  budgetHours: number;
  plannedToDateHours: number;
  recordedHours: number;
  remainingBudgetHours: number;
  /** Recorded / planned-to-date, as a whole percentage. */
  utilisation: number;
  /** Planned weekly hours from current allocations. */
  weeklyAllocatedHours: number;
  state: ProgressState;
  /** Careful, non-judgemental explanation shown next to the numbers. */
  note: string;
}

/** Tolerance band around the plan before the dashboard draws attention. */
export const PLAN_TOLERANCE = { below: 0.85, above: 1.1 } as const;

/**
 * Planned vs recorded hours for a project.
 *
 * `reportableEntries` must already be limited to entries the viewer may see
 * (submitted or approved timesheets for projects they manage). Draft entries
 * stay private to the employee until they submit.
 */
export function projectProgress(
  project: Project,
  reportableEntries: readonly TimeEntry[],
  allocations: readonly ProjectAssignment[],
): ProjectProgress {
  const recordedMinutes = reportableEntries
    .filter((e) => e.projectId === project.id)
    .reduce((s, e) => s + e.minutes, 0);
  const recordedHours = round1(project.historicalRecordedHours + recordedMinutes / 60);
  const ratio = project.plannedToDateHours > 0 ? recordedHours / project.plannedToDateHours : 0;
  const weeklyAllocatedHours = allocations
    .filter((a) => a.projectId === project.id)
    .reduce((s, a) => s + a.hoursPerWeek, 0);

  let state: ProgressState = "on_track";
  let note = "Recorded hours are within 15% of the plan.";
  if (ratio < PLAN_TOLERANCE.below) {
    state = "below_plan";
    note =
      "Recorded hours are below plan. This can reflect timesheets not yet submitted or a schedule change - review before drawing conclusions.";
  } else if (ratio > PLAN_TOLERANCE.above) {
    state = "above_plan";
    note = "Recorded hours exceed the plan to date. Check scope and allocations with the team.";
  }

  return {
    projectId: project.id,
    budgetHours: project.budgetHours,
    plannedToDateHours: project.plannedToDateHours,
    recordedHours,
    remainingBudgetHours: round1(project.budgetHours - recordedHours),
    utilisation: Math.round(ratio * 100),
    weeklyAllocatedHours,
    state,
    note,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
