import "server-only";

import type { Database } from "../domain/types";
import { getPrisma } from "./prisma";

/** What the timesheets and entries looked like before an action ran (id → JSON text). */
export interface TimesheetSnapshot {
  timesheets: Map<string, string>;
  entries: Map<string, string>;
}

export function snapshotTimesheets(db: Database): TimesheetSnapshot {
  return {
    timesheets: new Map(db.timesheets.map((t) => [t.id, JSON.stringify(t)])),
    entries: new Map(db.entries.map((e) => [e.id, JSON.stringify(e)])),
  };
}

/** "2026-11-23T09:05" → a Date the database can store */
function toDate(value: string | null): Date | null {
  return value ? new Date(value) : null;
}

/**
 * Compares the data with the snapshot and writes only what changed to MySQL,
 * all in one transaction (either everything is saved, or nothing is).
 * Does nothing when there is no DATABASE_URL.
 */
export async function saveTimesheetChanges(db: Database, before: TimesheetSnapshot): Promise<void> {
  const prisma = getPrisma();
  if (!prisma) return;

  const changedTimesheets = db.timesheets.filter((t) => before.timesheets.get(t.id) !== JSON.stringify(t));
  const changedEntries = db.entries.filter((e) => before.entries.get(e.id) !== JSON.stringify(e));
  const stillThere = new Set(db.entries.map((e) => e.id));
  const deletedEntryIds = [...before.entries.keys()].filter((id) => !stillThere.has(id));

  if (changedTimesheets.length === 0 && changedEntries.length === 0 && deletedEntryIds.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const t of changedTimesheets) {
      const fields = {
        status: t.status,
        submittedAt: toDate(t.submittedAt),
        employeeNote: t.employeeNote,
      };
      await tx.timesheet.upsert({
        where: { id: t.id },
        create: { id: t.id, employeeId: t.employeeId, weekStart: new Date(t.weekStart), ...fields },
        update: fields,
      });
      // Simplest way to keep the reviews in step: replace them all for this timesheet.
      await tx.projectReview.deleteMany({ where: { timesheetId: t.id } });
      if (t.projectReviews.length > 0) {
        await tx.projectReview.createMany({
          data: t.projectReviews.map((r) => ({
            timesheetId: t.id,
            projectId: r.projectId,
            status: r.status,
            reviewerId: r.reviewerId,
            note: r.note,
            decidedAt: toDate(r.decidedAt),
          })),
        });
      }
    }

    for (const e of changedEntries) {
      const fields = {
        employeeId: e.employeeId,
        projectId: e.projectId,
        date: new Date(e.date),
        minutes: e.minutes,
        taskLabel: e.taskLabel,
        note: e.note,
        origin: e.origin,
        source: e.source,
      };
      await tx.timeEntry.upsert({ where: { id: e.id }, create: { id: e.id, ...fields }, update: fields });
    }

    if (deletedEntryIds.length > 0) {
      await tx.timeEntry.deleteMany({ where: { id: { in: deletedEntryIds } } });
    }
  });

  console.log(
    `Saved to Azure MySQL: ${changedTimesheets.length} timesheet(s), ${changedEntries.length} entry change(s), ${deletedEntryIds.length} deletion(s).`,
  );
}