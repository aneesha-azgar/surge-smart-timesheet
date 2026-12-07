import type { Database, SessionUser, UserAccount } from "../domain/types";
import { isDemoModeEnabled } from "./demo-mode";
import { normaliseRoles } from "./permissions";

/**
 * Identity → account mapping.
 *
 * Microsoft (or the demo form) tells us WHO signed in. These functions decide
 * WHICH existing account that is. Accounts are never created here: someone
 * without an account is rejected, because there is no public sign-up.
 */

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Reads SURGE_DEV_ACCOUNT_MAP, e.g. "me@outlook.com=acc-kavindi,other@x.com=acc-ruwan".
 * Only used in demo mode, so a developer can try the real Microsoft button.
 */
function readDevAccountMap(): Map<string, string> {
  const map = new Map<string, string>();
  if (!isDemoModeEnabled()) return map;

  for (const pair of (process.env.SURGE_DEV_ACCOUNT_MAP ?? "").split(",")) {
    const separator = pair.lastIndexOf("=");
    if (separator < 1) continue; // blank or malformed: ignore it
    const email = normaliseEmail(pair.slice(0, separator));
    const accountId = pair.slice(separator + 1).trim();
    if (email && accountId) map.set(email, accountId);
  }
  return map;
}

/** Finds the existing account for an email address (case-insensitive), or null. */
export function findAccountByEmail(db: Database, email: unknown): UserAccount | null {
  if (typeof email !== "string") return null;
  const wanted = normaliseEmail(email);
  if (!wanted) return null;

  const employee = db.employees.find((e) => normaliseEmail(e.email) === wanted);
  const accountByEmployee = employee && db.accounts.find((a) => a.employeeId === employee.id);
  if (accountByEmployee) return accountByEmployee;

  // Demo mode only: the developer's own address, mapped to an existing account.
  const mappedId = readDevAccountMap().get(wanted);
  return db.accounts.find((a) => a.id === mappedId) ?? null;
}

/**
 * Builds the session user for an account id, or null if it no longer exists.
 * The role ALWAYS comes from the account record, never from the token or browser.
 */
export function findSessionUser(db: Database, accountId: unknown): SessionUser | null {
  if (typeof accountId !== "string") return null;
  const account = db.accounts.find((a) => a.id === accountId);
  const employee = account && db.employees.find((e) => e.id === account.employeeId);
  if (!account || !employee) return null;

  return {
    accountId: account.id,
    employeeId: employee.id,
    name: employee.name,
    title: employee.title,
    roles: normaliseRoles(account.roles),
    isDemo: isDemoModeEnabled(),
  };
}
