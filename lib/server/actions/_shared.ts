import "server-only";

import { refresh } from "next/cache";
import type { z } from "zod";
import { demoTimestamp, getCurrentWeekStart, getToday } from "../../domain/clock";
import type { ActionResult, SessionUser } from "../../domain/types";
import { getCurrentUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
import { saveTimesheetChanges, snapshotTimesheets, type TimesheetSnapshot } from "../../data/mysql-save";
import { parseInput } from "../../schemas/common";
import type { CommandContext } from "../../services/context";

/**
 * Helpers shared by the per-area Server Action files in this folder.
 *
 * This module is NOT a "use server" file: nothing here becomes a public
 * endpoint. Each area file ("use server") exports thin actions that call
 * run() or runParsed().
 *
 * Server Actions are public POST endpoints: every action re-resolves the
 * session on the server, treats its arguments as untrusted input, and
 * delegates to a service that enforces role and scope.
 */

export const SESSION_EXPIRED = { ok: false as const, error: "Your session has ended. Please sign in again." };

export type ActionContext = CommandContext & { today: string };

function contextFor(user: SessionUser): ActionContext {
  return { db: getDatabase(), actor: user, now: demoTimestamp(), weekStart: getCurrentWeekStart(), today: getToday() };
}

/** Writes what the action changed to MySQL. Returns false (and logs why) if that failed. */
async function persist(ctx: ActionContext, before: TimesheetSnapshot): Promise<boolean> {
  try {
    await saveTimesheetChanges(ctx.db, before);
    return true;
  } catch (error) {
    console.error("Could not save the change to Azure MySQL.", error);
    return false;
  }
}

const NOT_SAVED = " It could not be saved to the database, so it will be lost when the server restarts.";

/** Resolves the session, runs the command and refreshes the page on success. */
export async function run<T>(
  command: (ctx: ActionContext, user: SessionUser) => ActionResult<T>,
): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  const ctx = contextFor(user);
  const before = snapshotTimesheets(ctx.db);
  const result = command(ctx, user);
  if (!result.ok) return result;
  const saved = await persist(ctx, before);
  refresh();
  return saved ? result : { ...result, message: result.message + NOT_SAVED };
}

/**
 * The standard action for new features: session first, then the Zod schema,
 * then the command with typed input. Field errors go back to the form.
 *
 *   export async function assignMemberAction(raw: unknown) {
 *     return runParsed(assignMemberSchema, raw, assignMember);
 *   }
 */
export async function runParsed<S extends z.ZodType, T = undefined>(
  schema: S,
  raw: unknown,
  command: (ctx: ActionContext, input: z.output<S>) => ActionResult<T>,
): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  const parsed = parseInput(schema, raw);
  if (!parsed.ok) return parsed;
  const ctx = contextFor(user);
  const before = snapshotTimesheets(ctx.db);
  const result = command(ctx, parsed.data);
  if (!result.ok) return result;
  const saved = await persist(ctx, before);
  refresh();
  return saved ? result : { ...result, message: result.message + NOT_SAVED };
}

/* ---------- hand-written parsing used by the original timesheet actions ---------- */

export function text(value: unknown, max = 500): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function id(value: unknown): string {
  return typeof value === "string" && /^[a-z0-9-]{1,64}$/i.test(value) ? value : "";
}
