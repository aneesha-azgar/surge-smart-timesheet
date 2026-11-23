import "server-only";

import type { Database } from "../domain/types";
import { createSeedDatabase } from "./seed";

/**
 * In-memory demo repository.
 *
 * - Lives only on the server; the browser never receives the whole data set,
 *   only the role-scoped view models built in lib/queries.
 * - Pinned to globalThis so development hot reloads keep the current state.
 * - Resets when the server restarts (or via "Reset demo data").
 *
 * PRODUCTION: replace with a database-backed repository (see DATABASE_URL in
 * .env.example). The services in lib/services operate on the `Database`
 * interface, so the swap is contained to this module.
 */

const globalForStore = globalThis as typeof globalThis & { __surgeDemoDatabase?: Database };

export function getDatabase(): Database {
  globalForStore.__surgeDemoDatabase ??= createSeedDatabase();
  return globalForStore.__surgeDemoDatabase;
}

export function resetDatabase(): void {
  globalForStore.__surgeDemoDatabase = createSeedDatabase();
}
