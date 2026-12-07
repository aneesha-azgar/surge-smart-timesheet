"use server";

import { ACTIVITY_SOURCES } from "../../domain/enums";
import { hoursToMinutes } from "../../domain/format";
import type { ActionResult } from "../../domain/types";
import {
  acceptSuggestion,
  addEntry,
  deleteEntry,
  markNotificationsRead,
  markSuggestionCovered,
  rejectSuggestion,
  setSourcePreference,
  submitTimesheet,
  undoSuggestion,
  updateEntry,
} from "../../services/timesheet-commands";
import { id, run, text } from "./_shared";

/** Employee timesheet actions (feature 7): suggestions, entries, submission, preferences. */

/** Hours arrive as a decimal string or number from the form; stored as minutes. */
function minutesFromHours(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  return Number.isFinite(n) ? hoursToMinutes(n) : Number.NaN;
}

interface EntryPayload {
  date?: unknown;
  projectId?: unknown;
  taskLabel?: unknown;
  hours?: unknown;
  note?: unknown;
}

function parseEntry(input: EntryPayload) {
  return {
    date: text(input.date, 10),
    projectId: id(input.projectId),
    taskLabel: text(input.taskLabel, 200),
    minutes: minutesFromHours(input.hours),
    note: text(input.note, 600),
  };
}

/* ---------- Suggestions ---------- */

export async function acceptSuggestionAction(input: {
  suggestionId: unknown;
  edits?: EntryPayload;
  logSeparately?: unknown;
}): Promise<ActionResult<{ entryId: string }>> {
  return run((ctx) => {
    const edits = input.edits ? parseEntry(input.edits) : undefined;
    return acceptSuggestion(ctx, {
      suggestionId: id(input.suggestionId),
      edits: edits && {
        date: edits.date || undefined,
        projectId: edits.projectId || undefined,
        taskLabel: edits.taskLabel || undefined,
        minutes: Number.isNaN(edits.minutes) ? undefined : edits.minutes,
        note: edits.note,
      },
      logSeparately: input.logSeparately === true,
    });
  });
}

export async function rejectSuggestionAction(input: { suggestionId: unknown; reason?: unknown }): Promise<ActionResult> {
  return run((ctx) => rejectSuggestion(ctx, { suggestionId: id(input.suggestionId), reason: text(input.reason, 200) }));
}

export async function markSuggestionCoveredAction(input: { suggestionId: unknown }): Promise<ActionResult> {
  return run((ctx) => markSuggestionCovered(ctx, { suggestionId: id(input.suggestionId) }));
}

export async function undoSuggestionAction(input: { suggestionId: unknown }): Promise<ActionResult> {
  return run((ctx) => undoSuggestion(ctx, { suggestionId: id(input.suggestionId) }));
}

/* ---------- Entries & submission ---------- */

export async function saveEntryAction(
  input: EntryPayload & { entryId?: unknown },
): Promise<ActionResult<{ entryId: string } | undefined>> {
  return run((ctx) => {
    const entry = parseEntry(input);
    const entryId = id(input.entryId);
    return entryId ? updateEntry(ctx, { ...entry, entryId }) : addEntry(ctx, entry);
  });
}

export async function deleteEntryAction(input: { entryId: unknown }): Promise<ActionResult> {
  return run((ctx) => deleteEntry(ctx, { entryId: id(input.entryId) }));
}

export async function submitTimesheetAction(input: {
  weekStart: unknown;
  confirmed: unknown;
  note?: unknown;
}): Promise<ActionResult> {
  return run((ctx) =>
    submitTimesheet(ctx, { weekStart: text(input.weekStart, 10), confirmed: input.confirmed === true, note: text(input.note, 600) }),
  );
}

/* ---------- Preferences & notifications ---------- */

export async function setSourcePreferenceAction(input: { source: unknown; enabled: unknown }): Promise<ActionResult> {
  const source = ACTIVITY_SOURCES.find((s) => s === input.source);
  if (!source) return { ok: false, error: "Unknown source." };
  return run((ctx) => setSourcePreference(ctx, { source, enabled: input.enabled === true }));
}

export async function markNotificationsReadAction(): Promise<ActionResult> {
  return run((ctx) => markNotificationsRead(ctx));
}
