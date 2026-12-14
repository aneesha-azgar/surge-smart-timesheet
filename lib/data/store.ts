import "server-only";

import type { Database } from "../domain/types";
import { loadTimesheetsFromMySql } from "./mysql-timesheets";
import { createSeedDatabase } from "./seed";

/**
 * In-memory repository, filled from Azure MySQL when it is available.
 *
 * - Lives only on the server; the browser never receives the whole data set,
 *   only the role-scoped view models built in lib/queries.
 * - Pinned to globalThis so development hot reloads keep the current state.
 * - Timesheets and time entries are read from MySQL once per server start
 *   (ensureDatabaseLoaded). Everything else still comes from the demo seed.
 * - Changes made in the app are kept in memory only for now (saving to MySQL comes next).
 */

const globalForStore = globalThis as typeof globalThis & {
  __surgeDemoDatabase?: Database;
  __surgeDatabaseLoad?: Promise<void>;
};

export function getDatabase(): Database {
  globalForStore.__surgeDemoDatabase ??= createSeedDatabase();
  return globalForStore.__surgeDemoDatabase;
}

/**
 * Replaces the demo timesheets and time entries with the ones in MySQL.
 * Runs once; every later call waits for that same first load.
 * If MySQL can't be reached, the demo data stays and the app keeps working.
 */
export function ensureDatabaseLoaded(): Promise<void> {
  globalForStore.__surgeDatabaseLoad ??= (async () => {
    const db = getDatabase();
    try {
      const loaded = await loadTimesheetsFromMySql(db.entries);
      if (!loaded) {
        console.log("No DATABASE_URL set: using the demo timesheets.");
        return;
      }
      db.timesheets = loaded.timesheets;
      db.entries = loaded.entries;
      // New ids must continue after the highest one already in MySQL, so they never clash.
      const highest = loaded.entries
        .map((e) => Number(/-(\d+)$/.exec(e.id)?.[1] ?? 0))
        .reduce((max, n) => Math.max(max, n), 0);
      db.sequence = Math.max(db.sequence, highest);
      console.log(`Loaded ${loaded.timesheets.length} timesheets and ${loaded.entries.length} time entries from Azure MySQL.`);
    } catch (error) {
      console.error("Could not load timesheets from Azure MySQL, so the demo data is used instead.", error);
    }
  })();
  return globalForStore.__surgeDatabaseLoad;
}

export function resetDatabase(): void {
  globalForStore.__surgeDemoDatabase = createSeedDatabase();
  globalForStore.__surgeDatabaseLoad = undefined;
}