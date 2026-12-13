import "server-only";

import type {
  ActivitySource,
  EntryOrigin,
  ProjectReviewStatus,
  TimeEntry,
  TimesheetStatus,
  WeeklyTimesheet,
} from "../domain/types";
import { getPrisma } from "./prisma";

/** A MySQL DATE → "2026-11-23" */
function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** A MySQL DATETIME → "2026-11-23T09:05" (the format the app uses everywhere) */
function toStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Reads every timesheet (with its project reviews) and every time entry from MySQL
 * and turns them back into the app's own types. Returns null when there is no database.
 */
export async function loadTimesheetsFromMySql(
  demoEntries: TimeEntry[],
): Promise<{ timesheets: WeeklyTimesheet[]; entries: TimeEntry[] } | null> {
  const prisma = getPrisma();
  if (!prisma) return null;

  const [timesheetRows, entryRows] = await Promise.all([
    prisma.timesheet.findMany({ include: { reviews: true } }),
    prisma.timeEntry.findMany(),
  ]);

  const timesheets: WeeklyTimesheet[] = timesheetRows.map((t) => ({
    id: t.id,
    employeeId: t.employeeId,
    weekStart: toDay(t.weekStart),
    status: t.status as TimesheetStatus,
    submittedAt: t.submittedAt ? toStamp(t.submittedAt) : null,
    employeeNote: t.employeeNote,
    projectReviews: t.reviews.map((r) => ({
      projectId: r.projectId,
      status: r.status as ProjectReviewStatus,
      reviewerId: r.reviewerId,
      note: r.note,
      decidedAt: r.decidedAt ? toStamp(r.decidedAt) : null,
    })),
  }));

  // Two small fields are not stored in MySQL yet, so we copy them from the demo data.
  const demoById = new Map(demoEntries.map((e) => [e.id, e]));
  const entries: TimeEntry[] = entryRows.map((e) => ({
    id: e.id,
    employeeId: e.employeeId,
    date: toDay(e.date),
    projectId: e.projectId,
    taskKey: demoById.get(e.id)?.taskKey ?? null,
    taskLabel: e.taskLabel,
    minutes: e.minutes,
    note: e.note,
    origin: e.origin as EntryOrigin,
    source: e.source as ActivitySource | null,
    sourceSuggestionId: demoById.get(e.id)?.sourceSuggestionId ?? null,
  }));

  return { timesheets, entries };
}