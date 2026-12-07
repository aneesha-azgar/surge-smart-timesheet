import "server-only";

import { refresh } from "next/cache";
import type { z } from "zod";
import { demoTimestamp, getCurrentWeekStart, getToday } from "../../domain/clock";
import type { ActionResult, SessionUser } from "../../domain/types";
import { getCurrentUser } from "../../auth/session";
import { getDatabase } from "../../data/store";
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

/** Resolves the session, runs the command and refreshes the page on success. */
export async function run<T>(
  command: (ctx: ActionContext, user: SessionUser) => ActionResult<T>,
): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) return SESSION_EXPIRED;
  const result = command(contextFor(user), user);
  if (result.ok) refresh();
  return result;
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
  const result = command(contextFor(user), parsed.data);
  if (result.ok) refresh();
  return result;
}

/* ---------- hand-written parsing used by the original timesheet actions ---------- */

export function text(value: unknown, max = 500): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function id(value: unknown): string {
  return typeof value === "string" && /^[a-z0-9-]{1,64}$/i.test(value) ? value : "";
}
