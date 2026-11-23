"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { demoTimestamp, getCurrentWeekStart, getToday } from "../domain/clock";
import { hoursToMinutes } from "../domain/format";
import type { ActionResult, ActivitySource, SessionUser } from "../domain/types";
import { DEMO_PERSONA_COOKIE, getCurrentUser, isDemoModeEnabled, isDemoPersona } from "../auth/session";
import { getDatabase, resetDatabase } from "../data/store";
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
  type CommandContext,
} from "../services/timesheet-commands";
import { cancelLeave, requestLeave } from "../services/leave-commands";
import { decideLeave, reviewTimesheet, sendTimesheetReminder } from "../services/review-commands";

/**
 * Server Actions are public POST endpoints: every action re-resolves the
 * session on the server, treats its arguments as untrusted input, and
 * delegates to a service that enforces role and project scope.
 */

const SESSION_EXPIRED = { ok: false as const, error: "Your session has ended. Please sign in again." };

async function run<T>(
  command: (ctx: CommandContext & { today: string }, user: SessionUser) => ActionResult<T>,
): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  const ctx = { db: getDatabase(), actor: user, now: demoTimestamp(), weekStart: getCurrentWeekStart(), today: getToday() };
  const result = command(ctx, user);
  if (result.ok) refresh();
  return result;
}

/* ---------- input parsing (never trust the client) ---------- */

function text(value: unknown, max = 500): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function id(value: unknown): string {
  return typeof value === "string" && /^[a-z0-9-]{1,64}$/i.test(value) ? value : "";
}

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

/* ---------- Employee: suggestions ---------- */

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

/* ---------- Employee: entries & submission ---------- */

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

/* ---------- Employee: leave ---------- */

export async function requestLeaveAction(input: {
  type: unknown;
  startDate: unknown;
  endDate: unknown;
  portion: unknown;
  reason?: unknown;
}): Promise<ActionResult<{ leaveId: string; clashes: number }>> {
  return run((ctx) =>
    requestLeave(ctx, {
      type: text(input.type, 20),
      startDate: text(input.startDate, 10),
      endDate: text(input.endDate, 10),
      portion: text(input.portion, 10),
      reason: text(input.reason, 400),
    }),
  );
}

export async function cancelLeaveAction(input: { leaveId: unknown }): Promise<ActionResult> {
  return run((ctx) => cancelLeave(ctx, { leaveId: id(input.leaveId) }));
}

/* ---------- Manager ---------- */

export async function reviewTimesheetAction(input: {
  timesheetId: unknown;
  decision: unknown;
  note?: unknown;
}): Promise<ActionResult> {
  if (input.decision !== "approved" && input.decision !== "changes_requested") {
    return { ok: false, error: "Choose a decision." };
  }
  const decision = input.decision;
  return run((ctx) =>
    reviewTimesheet(ctx, { timesheetId: id(input.timesheetId), decision, note: text(input.note, 600) }),
  );
}

export async function decideLeaveAction(input: { leaveId: unknown; decision: unknown; note?: unknown }): Promise<ActionResult> {
  if (input.decision !== "approved" && input.decision !== "rejected") return { ok: false, error: "Choose a decision." };
  const decision = input.decision;
  return run((ctx) => decideLeave(ctx, { leaveId: id(input.leaveId), decision, note: text(input.note, 400) }));
}

export async function sendReminderAction(input: { employeeId: unknown; weekStart: unknown }): Promise<ActionResult> {
  return run((ctx) =>
    sendTimesheetReminder(ctx, { employeeId: id(input.employeeId), weekStart: text(input.weekStart, 10) }),
  );
}

/* ---------- Preferences & notifications ---------- */

export async function setSourcePreferenceAction(input: { source: unknown; enabled: unknown }): Promise<ActionResult> {
  const source = (["outlook", "jira", "github"] as const).find((s) => s === input.source);
  if (!source) return { ok: false, error: "Unknown source." };
  return run((ctx) => setSourcePreference(ctx, { source: source as ActivitySource, enabled: input.enabled === true }));
}

export async function markNotificationsReadAction(): Promise<ActionResult> {
  return run((ctx) => markNotificationsRead(ctx));
}

/* ---------- Demo-only session controls ---------- */

export async function chooseDemoPersonaAction(formData: FormData): Promise<void> {
  if (!isDemoModeEnabled()) redirect("/login");
  const accountId = formData.get("accountId");
  if (typeof accountId !== "string" || !isDemoPersona(accountId)) redirect("/demo");
  (await cookies()).set(DEMO_PERSONA_COOKIE, accountId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/dashboard");
}

export async function signOutDemoAction(): Promise<void> {
  (await cookies()).delete(DEMO_PERSONA_COOKIE);
  redirect(isDemoModeEnabled() ? "/demo" : "/login");
}

export async function resetDemoDataAction(): Promise<ActionResult> {
  if (!isDemoModeEnabled()) return { ok: false, error: "Demo mode is not enabled." };
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  resetDatabase();
  refresh();
  return { ok: true, message: "Demo data reset to its starting state" };
}
