import type { Database, SessionUser } from "../domain/types";

/**
 * Everything a command needs, passed in explicitly so commands stay pure and
 * testable: the store, the signed-in user and the clock.
 */
export interface CommandContext {
  db: Database;
  actor: SessionUser;
  /** Timestamp for audit records, e.g. "2026-11-27T14:32". */
  now: string;
  /** Monday of the week that is open for editing. */
  weekStart: string;
}
