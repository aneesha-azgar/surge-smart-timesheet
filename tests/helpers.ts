import { createSeedDatabase, CURRENT_WEEK } from "../lib/data/seed";
import type { Database, SessionUser } from "../lib/domain/types";
import { normaliseRoles } from "../lib/auth/permissions";
import type { CommandContext } from "../lib/services/context";

export const TODAY = "2026-11-27";

export function userFor(db: Database, accountId: string): SessionUser {
  const account = db.accounts.find((a) => a.id === accountId)!;
  const employee = db.employees.find((e) => e.id === account.employeeId)!;
  return {
    accountId,
    employeeId: employee.id,
    name: employee.name,
    title: employee.title,
    roles: normaliseRoles(account.roles),
    isDemo: true,
  };
}

export function contextFor(accountId: string, db: Database = createSeedDatabase()): CommandContext & { today: string } {
  return { db, actor: userFor(db, accountId), now: "2026-11-27T15:00", weekStart: CURRENT_WEEK, today: TODAY };
}

export function as(ctx: CommandContext & { today: string }, accountId: string): CommandContext & { today: string } {
  return { ...ctx, actor: userFor(ctx.db, accountId) };
}
